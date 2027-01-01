import { buildSummariesBatch } from "@/lib/listing/build-summaries-batch";
import { listingRowToFeedCard } from "@/lib/opportunities/listing-row-to-feed-card";
import {
  diversifyByPostalPrefix,
  loadNationalBrowseRows,
  scoreBrowseRow,
} from "@/lib/listing/national-browse-feed";
import {
  OPPORTUNITY_FEED_DEFAULTS,
  listingWithinFreshWindow,
} from "@/lib/listing/opportunity-qualify";
import { isListingRankable } from "@/lib/listing/listing-rankable";
import { isResidentialPropertyKind } from "@/lib/listing/residential-kind";
import { resolveListingSqm } from "@/lib/listing/resolve-sqm";
import {
  dbErrorFromUnknown,
  isLikelyUnreachable,
  publicDbError,
  unreachableSupabasePayload,
} from "@/lib/ops/db-api-errors";
import { probeSupabase } from "@/lib/ops/verify-supabase";
import { applyShowcaseParityToCards } from "@/lib/opportunities/apply-showcase-parity-to-cards";
import { createAdminClient } from "@/lib/supabase/admin";
import { unstable_cache } from "next/cache";
import {
  applyShowcaseLimit,
  entitlementsFor,
  redactSourceUrl,
  type Entitlements,
} from "@/lib/platform/entitlements";
import { getRequestPlanContext } from "@/lib/platform/plan-context";
import { getCatalogDb, requireAppUser } from "@/lib/supabase/request-client";
import { NextRequest, NextResponse } from "next/server";
import { feedOpportunityTriple } from "@/lib/engine-v2/canonical-opportunity";
import {
  loadPublishedOpportunityFieldsByIds,
  mergePublishedOpportunityFields,
} from "@/lib/engine-v2/load-published-listing-opportunity";
import { loadAnalysisByListingIds } from "@/lib/engine-v2/load-analysis-map";
import { listingRowForFeedFromDb } from "@/lib/opportunities/listing-row-to-feed-card";
import { ACTIVE_ENGINE_VERSION, isEngineV2Active, isEngineV2Preview } from "@/lib/engine-v2/constants";
import {
  applyV2FeedPolicy,
  cardHasSyncedEngineV2,
  rankEscaparateCards,
} from "@/lib/engine-v2/feed-ranking";
import {
  capFeedByCityAndPortal,
  dedupeByCityPriceSqm,
  dedupeFeedCards,
} from "@/lib/listing/feed-dedupe";
import { countListableTrue } from "@/lib/listing/backfill-listable.server";
import { loadListableShowcasePage } from "@/lib/listing/listable-feed.server";
import { loadVerifiedAnalysisFeedBoost } from "@/lib/listing/verified-analysis-feed-boost.server";
import {
  getListingPublicViewFromRow,
  syncSummaryOpportunityFromPublicView,
} from "@/lib/listing/get-listing-public-view";
import {
  compareFeedRank,
  promoteVerifiedFeedCards,
  decodeFeedCursor,
  encodeFeedCursor,
  rowAfterFeedCursor,
  type FeedCursor,
} from "@/lib/opportunities/feed-cursor";
import { loadFeedShowcasePage } from "@/lib/opportunities/load-feed-showcase.server";
import { loadFilteredFeedShowcasePage } from "@/lib/opportunities/filtered-feed-showcase.server";
import {
  emptyFeedMessageForFilters,
  feedFiltersFromParams,
  hasServerFeedFilters,
} from "@/lib/listing/feed-filters-server";
import { applyCdnCacheHeaders, cacheControlForCatalogFeed } from "@/lib/api/cdn-cache";
import {
  isListableColumnReady,
  listableColumnReadyFast,
  shouldFilterFeedByListable,
  withListableFilter,
} from "@/lib/listing/listable-column-ready";
import { FEED_LIMIT_MAX, parseFeedLimitParam } from "@/lib/api/parse-feed-limit";

/**
 * Escaparate de Oportunidades.
 *
 * Rendimiento: el feed devuelve solo las tarjetas (precio, m², descuento, score,
 * foto, municipio y pin). El resumen completo (INE, comparables, demografía,
 * notariado) se pide aparte al abrir una ficha, con
 * /api/opportunities?summary=ID. Antes cada tarjeta arrastraba ~2 KB de resumen:
 * 447 KB por 200 pisos y 8,7 s de respuesta.
 */

const RETURN_LIMIT = 100;

function parseFeedLimit(raw: string | null): number | { error: string } {
  return parseFeedLimitParam(raw, { defaultLimit: RETURN_LIMIT, max: FEED_LIMIT_MAX });
}

function parseFeedOffset(raw: string | null): number | { error: string } {
  if (raw == null || raw === "") return 0;
  const n = Number(raw);
  if (!Number.isFinite(n) || Math.floor(n) !== n || n < 0) {
    return { error: "offset must be a non-negative integer" };
  }
  return n;
}
/** Mínimo de oportunidades marcadas para priorizarlas; el catálogo siempre se rellena hasta `limit`. */
const ESCAPARATE_MIN_STORED = 1;
const FEED_PRICE_MIN = 25_000;
const FEED_PRICE_MAX = 600_000;
const FEED_SQM_MIN = 30;
const FEED_DISCOUNT_MIN = 4;

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 120;

const LISTING_SELECT = `
  id, title, price, sqm, city, postal_code, ccaa, geocode_quality, source_portal, source_url,
  thumbnail_url, bedrooms, bathrooms, scraped_at, property_kind,
  is_opportunity, opportunity_score, opportunity_discount_pct, opportunity_valuation_mid,
  opportunity_computed_at, opportunity_engine_version, opportunity_discount_verified,
  opportunity_needs_review, opportunity_data_confidence,
  price_drop_pct, price_previous,
  listing_investment ( rent_est, roi_gross, rent_confidence, comparables_count )
`;

type Inv = {
  rent_est: number | null;
  roi_gross: number | null;
  rent_confidence: string | null;
  comparables_count: number;
};

type Row = Record<string, unknown>;

function invRow(raw: unknown): Inv | null {
  if (Array.isArray(raw)) return (raw[0] as Inv) ?? null;
  return (raw as Inv) ?? null;
}

function isFeedWorthy(discountPct: number | null, roiGross: number | null, price: number): boolean {
  if (discountPct != null && (discountPct < -20 || discountPct > 60)) return false;
  if ((discountPct ?? 0) >= FEED_DISCOUNT_MIN) return true;
  if ((roiGross ?? 0) >= 6) return true;
  if (price <= 250_000 && (roiGross ?? 0) >= 5) return true;
  return false;
}

async function loadEntitlements(): Promise<Entitlements> {
  const { planId, user, isAdmin } = await getRequestPlanContext();
  return entitlementsFor(isAdmin ? "plus" : planId, { loggedIn: Boolean(user) });
}

function packageItems(items: ReturnType<typeof rowToCard>[], ent: Entitlements) {
  const redacted = items.map((i) => redactSourceUrl(i, ent));
  const { items: slice, totalHidden } = applyShowcaseLimit(redacted, ent);
  return { items: slice, hiddenByPlan: totalHidden };
}

async function packageFeedItems<T extends ReturnType<typeof rowToCard>>(
  items: T[],
  ent: Entitlements
): Promise<ReturnType<typeof packageItems>> {
  const admin = createAdminClient();
  const aligned = await applyShowcaseParityToCards(admin, items);
  return packageItems(aligned as T[], ent);
}

function rowToCard(r: Row) {
  const card = listingRowToFeedCard({
    id: r.id as string,
    title: r.title as string | null,
    price: Number(r.price),
    sqm: r.sqm as number | null,
    city: r.city as string | null,
    postal_code: r.postal_code as string | null,
    property_kind: r.property_kind as string | null,
    source_portal: r.source_portal as string | null,
    source_url: r.source_url as string | null,
    thumbnail_url: r.thumbnail_url as string | null,
    bedrooms: r.bedrooms as number | null,
    bathrooms: r.bathrooms as number | null,
    scraped_at: r.scraped_at as string | null,
    opportunity_score: r.opportunity_score != null ? Number(r.opportunity_score) : null,
    opportunity_discount_pct:
      r.opportunity_discount_pct != null ? Number(r.opportunity_discount_pct) : null,
    opportunity_valuation_mid:
      r.opportunity_valuation_mid != null ? Number(r.opportunity_valuation_mid) : null,
    opportunity_computed_at: r.opportunity_computed_at as string | null,
    opportunity_engine_version: r.opportunity_engine_version as string | null,
    opportunity_discount_verified: r.opportunity_discount_verified as boolean | null,
    opportunity_needs_review: r.opportunity_needs_review as boolean | null,
    opportunity_data_confidence: r.opportunity_data_confidence as string | null,
    price_drop_pct: r.price_drop_pct != null ? Number(r.price_drop_pct) : null,
    price_previous: r.price_previous != null ? Number(r.price_previous) : null,
    listing_investment: invRow(r.listing_investment),
  });
  return { ...card, lng: null as number | null, lat: null as number | null };
}

async function attachPins(
  supabase: ReturnType<typeof getCatalogDb>,
  items: { id: string; lng: number | null; lat: number | null }[]
) {
  const pinIds = items.map((x) => x.id);
  if (!pinIds.length) return;
  const { data: pinRows } = await supabase.rpc("listings_pins_by_ids", { ids: pinIds });
  const pinById = new Map<string, { lng: number; lat: number }>();
  for (const p of pinRows ?? []) {
    const row = p as { id: string; lng: number; lat: number };
    if (row.lng != null && row.lat != null) pinById.set(row.id, { lng: row.lng, lat: row.lat });
  }
  for (const it of items) {
    const pin = pinById.get(it.id);
    it.lng = pin?.lng ?? null;
    it.lat = pin?.lat ?? null;
  }
}

function freshSinceIso() {
  return new Date(Date.now() - OPPORTUNITY_FEED_DEFAULTS.maxScrapedAgeDays * 86400000).toISOString();
}

function residential(rows: Row[]) {
  return rows.filter((r) => {
    if (!isResidentialPropertyKind(r.property_kind as string | null)) return false;
    if (!listingWithinFreshWindow(r.scraped_at as string | null)) return false;
    const price = Number(r.price);
    if (!Number.isFinite(price)) return false;
    return isListingRankable({
      price,
      sqm: resolveListingSqm(r.sqm as number | null, r.title as string | null),
      geocode_quality: r.geocode_quality as number | null,
      city: r.city as string | null,
    });
  });
}

/** 1) Feed nacional marcado por el job (camino rápido). */
async function loadStoredFlags(
  supabase: ReturnType<typeof getCatalogDb>,
  cp: string | undefined,
  max: number,
  listableReady: boolean
) {
  let q = supabase
    .from("listings")
    .select(LISTING_SELECT)
    .eq("status", "active")
    .eq("operation", "sale");
  q = withListableFilter(q, listableReady);
  q = q
    .eq("is_opportunity", true)
    .gte("scraped_at", freshSinceIso())
    .gte("price", FEED_PRICE_MIN)
    .lte("price", FEED_PRICE_MAX)
    .gte("sqm", FEED_SQM_MIN)
    .neq("source_portal", "demo")
    .order("opportunity_score", { ascending: false, nullsFirst: false })
    .order("scraped_at", { ascending: false })
    .limit(Math.min(160, max * 2));

  if (cp?.length === 5) q = q.eq("postal_code", cp);

  const { data, error } = await q;
  if (error) throw error;
  return residential((data ?? []) as Row[]);
}

/** Escaparate v2 verificado (prioridad G2). */
async function loadV2VerifiedEscaparate(
  supabase: ReturnType<typeof getCatalogDb>,
  cp: string | undefined,
  max: number,
  listableReady: boolean
) {
  let q = supabase
    .from("listings")
    .select(LISTING_SELECT)
    .eq("status", "active")
    .eq("operation", "sale");
  q = withListableFilter(q, listableReady);
  q = q
    .eq("opportunity_engine_version", ACTIVE_ENGINE_VERSION)
    .eq("opportunity_discount_verified", true)
    .in("opportunity_data_confidence", ["A", "B"])
    .eq("opportunity_needs_review", false)
    .gte("scraped_at", freshSinceIso())
    .gte("price", FEED_PRICE_MIN)
    .lte("price", FEED_PRICE_MAX)
    .gte("sqm", FEED_SQM_MIN)
    .neq("source_portal", "demo")
    .order("opportunity_score", { ascending: false, nullsFirst: false })
    .limit(Math.min(160, max * 2));

  if (cp?.length === 5) q = q.eq("postal_code", cp);

  const { data, error } = await q;
  if (error) throw error;
  return residential((data ?? []) as Row[]);
}

/**
 * 2) Escaparate nacional: vivienda accesible y reciente de toda España.
 *    Ordena por economías reales (€/m² frente a la referencia provincial y ROI)
 *    sin tener que construir resúmenes completos.
 */
async function loadNationalEscaparate(
  supabase: ReturnType<typeof getCatalogDb>,
  cp: string | undefined,
  max: number,
  listableReady: boolean
) {
  let q = supabase
    .from("listings")
    .select(LISTING_SELECT)
    .eq("status", "active")
    .eq("operation", "sale");
  q = withListableFilter(q, listableReady);
  q = q.gte("scraped_at", freshSinceIso())
    .gte("price", FEED_PRICE_MIN)
    .lte("price", FEED_PRICE_MAX)
    .gte("sqm", FEED_SQM_MIN)
    .neq("source_portal", "demo")
    .order("scraped_at", { ascending: false })
    .limit(Math.min(150, max * 2));

  if (cp?.length === 5) q = q.eq("postal_code", cp);

  const { data, error } = await q;
  if (error) throw error;

  const rows = residential((data ?? []) as Row[]);
  const scored = rows
    .map((r) => {
      const card = rowToCard(r);
      if (!isFeedWorthy(card.discountPct, card.roi, card.price)) return null;
      // Prioridad: chollo real → rentabilidad → frescura.
      const bonus =
        (card.discountPct ?? 0) * 1.5 +
        (card.roi ?? 0) * 2 +
        (card.scrapedAt && Date.now() - Date.parse(card.scrapedAt) < 7 * 86400000 ? 12 : 0);
      return { card, score: Math.round((card.score ?? 40) + bonus) };
    })
    .filter((x): x is { card: ReturnType<typeof rowToCard>; score: number } => x != null)
    .sort((a, b) => b.score - a.score);

  return scored.map((x) => ({ ...x.card, score: Math.max(x.card.score ?? 0, Math.min(100, x.score)) }));
}

/** 3) Último recurso: cualquier vivienda activa en venta (sin recortar por precio). */
async function loadFallback(
  supabase: ReturnType<typeof getCatalogDb>,
  cp: string | undefined,
  max: number,
  listableReady: boolean
) {
  let q = supabase
    .from("listings")
    .select(LISTING_SELECT)
    .eq("status", "active")
    .eq("operation", "sale");
  q = withListableFilter(q, listableReady);
  q = q.neq("source_portal", "demo")
    .gt("price", 5000)
    .order("scraped_at", { ascending: false })
    .limit(Math.min(150, max * 2));
  if (cp?.length === 5) q = q.eq("postal_code", cp);
  const { data, error } = await q;
  if (error) throw error;
  return residential((data ?? []) as Row[]).map(rowToCard);
}

/** Recap precalculado para un piso concreto (al abrir la ficha). */
/** Oportunidades marcadas (rápido); el GET siempre mezcla catálogo nacional después. */
async function mergeEscaparateRows(
  supabase: ReturnType<typeof getCatalogDb>,
  cp: string | undefined,
  lim: number,
  listableReady: boolean
) {
  const [v2rows, stored] = await Promise.all([
    loadV2VerifiedEscaparate(supabase, cp, lim, listableReady),
    loadStoredFlags(supabase, cp, lim, listableReady),
  ]);
  const seen = new Set<string>();
  const merged: Row[] = [];
  for (const r of [...v2rows, ...stored]) {
    const id = String(r.id);
    if (seen.has(id)) continue;
    seen.add(id);
    merged.push(r);
  }
  return merged;
}

const cachedNationalStoredCards = unstable_cache(
  async (rowLimit: number) => {
    const admin = createAdminClient();
    const listableReady = await shouldFilterFeedByListable();
    const rows = await mergeEscaparateRows(admin, undefined, rowLimit, listableReady);
    return rows.map(rowToCard);
  },
  ["api-opportunities-stored-national-v5-listable-fallback"],
  { revalidate: 45 }
);

async function summarizeOne(
  supabase: ReturnType<typeof getCatalogDb>,
  row: Row
) {
  const inv = invRow(row.listing_investment);
  const summary = await buildSummariesBatch(supabase, [
    {
      id: row.id as string,
      price: Number(row.price),
      sqm: resolveListingSqm(row.sqm as number | null, row.title as string | null),
      title: row.title as string | null,
      bedrooms: row.bedrooms as number | null,
      postal_code: row.postal_code as string | null,
      city: row.city as string | null,
      ccaa: row.ccaa as string | null,
      property_kind: row.property_kind as string | null,
      source_portal: row.source_portal as string | null,
      source_url: row.source_url as string | null,
      scraped_at: row.scraped_at as string | null,
      opportunity_score:
        row.opportunity_score != null ? Number(row.opportunity_score) : null,
      opportunity_discount_pct:
        row.opportunity_discount_pct != null ? Number(row.opportunity_discount_pct) : null,
      opportunity_valuation_mid:
        row.opportunity_valuation_mid != null ? Number(row.opportunity_valuation_mid) : null,
      opportunity_computed_at: row.opportunity_computed_at as string | null,
      is_opportunity: row.is_opportunity as boolean | null,
      opportunity_engine_version: row.opportunity_engine_version as string | null,
      opportunity_discount_verified: row.opportunity_discount_verified as boolean | null,
      opportunity_needs_review: row.opportunity_needs_review as boolean | null,
      opportunity_data_confidence: row.opportunity_data_confidence as string | null,
      listing_investment: inv,
    },
  ]);
  const raw = summary[row.id as string] ?? null;
  if (!raw) return null;
  return syncSummaryOpportunityFromPublicView(row as Row, raw);
}

export async function GET(req: NextRequest) {
  const p = req.nextUrl.searchParams;
  const cp = p.get("cp")?.replace(/\D/g, "").slice(0, 5);
  const limitParsed = parseFeedLimit(p.get("limit"));
  if (typeof limitParsed !== "number") {
    return NextResponse.json(
      { error: limitParsed.error, code: "BAD_REQUEST" },
      { status: 400 }
    );
  }
  const offsetParsed = parseFeedOffset(p.get("offset"));
  if (typeof offsetParsed !== "number") {
    return NextResponse.json(
      { error: offsetParsed.error, code: "BAD_REQUEST" },
      { status: 400 }
    );
  }
  const max = limitParsed;
  const offset = offsetParsed;
  const cursorRaw = p.get("cursor");
  const withSummaryId = p.get("summary");
  const debugOpportunity = p.get("debugOpportunity") === "1";
  const withPins = p.get("pins") !== "0";
  /** Portada / Inicio: diversidad 2·ciudad. Oportunidades: catálogo listable completo. */
  const showcaseDiversify = p.get("showcase") === "1";

  let feedCursor: { score: number; id: string; rank?: number } | null = null;
  if (cursorRaw) {
    const decoded = decodeFeedCursor(cursorRaw);
    if ("error" in decoded) {
      return NextResponse.json(
        { error: decoded.error, code: "BAD_REQUEST" },
        { status: 400 }
      );
    }
    feedCursor = decoded;
    if (offsetParsed !== 0) {
      return NextResponse.json(
        { error: "offset cannot be used with cursor", code: "BAD_REQUEST" },
        { status: 400 }
      );
    }
  }

  const auth = await requireAppUser();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error, code: "AUTH" }, { status: auth.status });
  }

  const supabase = getCatalogDb();

  try {
    // Resumen de un solo inmueble (ficha abierta).
    if (withSummaryId) {
      const ent = await loadEntitlements();
      if (!ent.canViewMarketAnalysis) {
        return NextResponse.json(
          { premiumRequired: true, error: "Análisis de mercado en planes de pago." },
          { status: 402 }
        );
      }
      const { data, error } = await supabase
        .from("listings")
        .select(LISTING_SELECT)
        .eq("id", withSummaryId)
        .maybeSingle();
      if (error) throw error;
      if (!data) return NextResponse.json({ error: "not_found" }, { status: 404 });
      const summary = await summarizeOne(supabase, data as Row);
      if (!debugOpportunity) {
        return NextResponse.json({ summary });
      }
      const pubMap = await loadPublishedOpportunityFieldsByIds([withSummaryId]);
      const adminOverlay = pubMap.get(withSummaryId) ?? null;
      const mergedListing = mergePublishedOpportunityFields(
        { ...(data as Row), id: withSummaryId },
        adminOverlay ?? undefined
      );
      const feedRow = listingRowForFeedFromDb(mergedListing as Record<string, unknown>);
      const analysisMap = await loadAnalysisByListingIds([withSummaryId]);
      const { feedCard, summaryOpportunity } = feedOpportunityTriple(
        feedRow,
        analysisMap.get(withSummaryId)
      );
      const opportunityTrace = {
        listingId: withSummaryId,
        readFromUserClient: {
          opportunity_engine_version: (data as Row).opportunity_engine_version,
          opportunity_score: (data as Row).opportunity_score,
          opportunity_discount_pct: (data as Row).opportunity_discount_pct,
          opportunity_discount_verified: (data as Row).opportunity_discount_verified,
        },
        readFromAdmin: adminOverlay,
        feedCardAfterPolicy: feedCard
          ? {
              score: feedCard.score,
              discountPct: feedCard.discountPct,
              discountVerified: feedCard.discountVerified,
            }
          : null,
        summaryOpportunityFromFeedPolicy: summaryOpportunity,
        summaryResponseOpportunity: summary?.opportunity ?? null,
      };
      console.info("[opportunities-summary-opportunity-trace]", JSON.stringify(opportunityTrace));
      return NextResponse.json({ summary, opportunityTrace });
    }

    const entPromise = loadEntitlements();
    const fastListable = listableColumnReadyFast();
    const serverFilters = feedFiltersFromParams(p);
    const serverFiltersActive = hasServerFeedFilters(serverFilters);

    /** Nacional: tabla precalculada (verificados primero). CP / fallback siguen el camino vivo. */
    if (!cp) {
      if (serverFiltersActive) {
        const filtered = await loadFilteredFeedShowcasePage({
          limit: max,
          cursor: feedCursor,
          filters: serverFilters,
        });
        const ent = await entPromise;
        const listableColumnReady = fastListable;
        let pageItems = filtered.items;
        if (showcaseDiversify) {
          pageItems = capFeedByCityAndPortal(pageItems, max, {
            maxPerCity: 2,
            maxPortalFraction: 0.28,
          });
        }
        const itemsWithThumbs = pageItems.map((c) => ({
          ...c,
          lng: c.lng ?? null,
          lat: c.lat ?? null,
          thumbnail_url: c.thumbnailUrl ?? null,
        }));
        const packaged = await packageFeedItems(itemsWithThumbs, ent);
        const missingPins = packaged.items.some((i) => i.lng == null || i.lat == null);
        if (withPins && missingPins) await attachPins(supabase, packaged.items);
        const res = NextResponse.json({
          items: packaged.items,
          totalQualified: filtered.totalQualified,
          scanned: filtered.totalQualified,
          catalogListableTotal: filtered.totalQualified,
          source: "feed_showcase",
          cp: null,
          offset: feedCursor ? 0 : offset,
          cursor: feedCursor ? cursorRaw : null,
          nextCursor: filtered.nextCursor,
          hasMore: Boolean(filtered.nextCursor),
          preview: ent.previewMode,
          plan: ent.planId,
          showcaseLimit: ent.showcaseLimit,
          hiddenByPlan: packaged.hiddenByPlan,
          engineV2Preview: isEngineV2Preview(),
          listableColumnReady,
          listableFilterActive: fastListable,
          ...(packaged.items.length === 0
            ? { emptyFilterHint: emptyFeedMessageForFilters(serverFilters) }
            : {}),
        });
        applyCdnCacheHeaders(res, cacheControlForCatalogFeed(req, ent.canViewSourcePortal), {
          varyCookie: true,
        });
        return res;
      }

      const pre = await loadFeedShowcasePage({
        limit: showcaseDiversify ? Math.min(FEED_LIMIT_MAX, max * 3) : max,
        offset,
        cursor: feedCursor,
      });
      if (pre && pre.items.length) {
        const ent = await entPromise;
        const listableColumnReady = fastListable;
        let pageItems = pre.items;
        if (showcaseDiversify) {
          pageItems = capFeedByCityAndPortal(pageItems, max, {
            maxPerCity: 2,
            maxPortalFraction: 0.28,
          });
        } else if (pageItems.length > max) {
          pageItems = pageItems.slice(0, max);
        }
        const itemsWithThumbs = pageItems.map((c) => ({
          ...c,
          lng: c.lng ?? null,
          lat: c.lat ?? null,
          thumbnail_url: c.thumbnailUrl ?? null,
        }));
        const packaged = await packageFeedItems(itemsWithThumbs, ent);
        const missingPins = packaged.items.some((i) => i.lng == null || i.lat == null);
        if (withPins && missingPins) await attachPins(supabase, packaged.items);
        const last = packaged.items.at(-1);
        // Con diversidad (cap por ciudad/portal) la página puede quedar por debajo de `max`
        // sin que se haya consumido todo el feed: el cursor avanza por `pre.nextRank`
        // (último rank consumido) en vez de cortar el recorrido.
        const hasMore = !pre.exhausted;
        const nextRank = hasMore ? pre.nextRank : undefined;
        const cursorOut =
          last && hasMore && packaged.items.length > 0
            ? encodeFeedCursor({
                score: last.score ?? last.engineScore ?? -1,
                id: last.id,
                ...(typeof nextRank === "number" ? { rank: nextRank } : {}),
              })
            : null;
        const res = NextResponse.json({
          items: packaged.items,
          // (1) Navegable = contado: el total mostrado es lo que realmente se puede recorrer
          // en el feed precalculado (no el COUNT(*) bruto de la tabla).
          totalQualified: pre.scanned,
          scanned: pre.scanned,
          catalogListableTotal: pre.catalogListableTotal,
          source: pre.source,
          cp: null,
          offset: feedCursor ? 0 : offset,
          cursor: feedCursor ? cursorRaw : null,
          nextCursor: cursorOut,
          hasMore: Boolean(cursorOut),
          preview: ent.previewMode,
          plan: ent.planId,
          showcaseLimit: ent.showcaseLimit,
          hiddenByPlan: packaged.hiddenByPlan,
          engineV2Preview: isEngineV2Preview(),
          listableColumnReady,
          listableFilterActive: fastListable,
        });
        applyCdnCacheHeaders(res, cacheControlForCatalogFeed(req, ent.canViewSourcePortal), {
          varyCookie: true,
        });
        return res;
      }
    }

    const listableColumnReady = await isListableColumnReady();
    const listableReady = await shouldFilterFeedByListable();

    let items: ReturnType<typeof rowToCard>[];
    let source: "stored" | "fallback" | "escaparate" | "national" | "showcase_listable" =
      "national";
    let scanned = 0;

    const ent = await entPromise;

    let catalogListableTotal: number | null = null;
    let feedExhausted = false;
    let oppScoreById = new Map<string, number>();

    if (listableReady) {
      try {
        const admin = createAdminClient();
        const { data: meta } = await admin
          .from("feed_showcase_meta")
          .select("listable_count")
          .eq("id", 1)
          .maybeSingle();
        catalogListableTotal =
          meta?.listable_count != null
            ? Number(meta.listable_count)
            : ((await countListableTrue(admin)) ?? null);
      } catch {
        catalogListableTotal = null;
      }

      /** Cursor API = score público (vista canónica); no reutilizar como cursor SQL de opportunity_score. */
      let dbCursor: FeedCursor | null = null;
      let rankedPool: ReturnType<typeof rowToCard>[] = [];
      oppScoreById = new Map<string, number>();
      let rawScanned = 0;
      let pageItems: ReturnType<typeof rowToCard>[] = [];
      let loops = 0;
      const loopCap = showcaseDiversify ? 4 : 3;

      /** Boost nacional solo sin filtro CP (evita mezclar escaparate global en búsqueda postal — G11). */
      if (!feedCursor && offset === 0 && cp?.length !== 5) {
        const boostRows = await loadVerifiedAnalysisFeedBoost(max * 2, listableReady);
        if (boostRows.length) {
          const boostIds = boostRows.map((r) => String(r.id));
          const boostAnalysis = await loadAnalysisByListingIds(boostIds);
          const boostCards = boostRows
            .map((r) => {
              const analysis = boostAnalysis.get(String(r.id));
              const view = getListingPublicViewFromRow(r, analysis);
              if (!view) return null;
              const engineScore: number | null =
                analysis?.score_for_ranking ??
                analysis?.score_adjusted ??
                analysis?.score ??
                view.card.engineScore ??
                view.card.score ??
                null;
              return {
                ...view.card,
                engineScore,
                lng: null as number | null,
                lat: null as number | null,
              };
            })
            .filter((c) => c != null) as ReturnType<typeof rowToCard>[];
          rankedPool = dedupeByCityPriceSqm(dedupeFeedCards(boostCards));
          rankedPool.sort(compareFeedRank);
        }
      }

      while (!feedExhausted && loops < loopCap) {
        loops += 1;
        const page = await loadListableShowcasePage(supabase, {
          cp,
          limit: 280,
          cursor: dbCursor,
          listableReady: true,
        });
        rawScanned += page.rows.length;
        if (!page.rows.length) {
          feedExhausted = true;
          break;
        }
        const pageIds = page.rows.map((r) => String(r.id));
        const analysisMap = await loadAnalysisByListingIds(pageIds);
        for (const r of page.rows) {
          const id = String(r.id);
          const analysis = analysisMap.get(id);
          const engineScore =
            analysis?.score_for_ranking ??
            analysis?.score_adjusted ??
            analysis?.score ??
            Number(r.opportunity_score ?? -1);
          oppScoreById.set(id, engineScore);
        }
        const cards = page.rows
          .map((r) => {
            const analysis = analysisMap.get(String(r.id));
            const view = getListingPublicViewFromRow(r, analysis);
            if (!view) return null;
            const engineScore: number | null =
              analysis?.score_for_ranking ??
              analysis?.score_adjusted ??
              analysis?.score ??
              view.card.engineScore ??
              view.card.score ??
              null;
            return {
              ...view.card,
              engineScore,
              lng: null as number | null,
              lat: null as number | null,
            };
          })
          .filter((c) => c != null) as ReturnType<typeof rowToCard>[];
        rankedPool = dedupeByCityPriceSqm(dedupeFeedCards([...rankedPool, ...cards]));
        rankedPool.sort(compareFeedRank);
        const lastRow = page.rows.at(-1)!;
        dbCursor = {
          score: Number(lastRow.opportunity_score ?? -1),
          id: String(lastRow.id),
        };
        if (page.exhausted) feedExhausted = true;
        if (feedCursor) {
          const afterCursor = rankedPool.filter((c) =>
            rowAfterFeedCursor({ score: c.score ?? -1, id: c.id }, feedCursor)
          );
          pageItems = afterCursor.slice(0, max);
        } else if (cp?.length === 5) {
          const cpRanked =
            !feedCursor && offset === 0 ? promoteVerifiedFeedCards(rankedPool) : rankedPool;
          pageItems = cpRanked
            .filter((c) => String(c.postalCode ?? "").replace(/\D/g, "").slice(0, 5) === cp)
            .slice(0, max);
        } else if (showcaseDiversify) {
          pageItems = capFeedByCityAndPortal(promoteVerifiedFeedCards(rankedPool), max, {
            maxPerCity: 2,
            maxPortalFraction: 0.28,
          });
        } else {
          pageItems = capFeedByCityAndPortal(
            !feedCursor && offset === 0 ? promoteVerifiedFeedCards(rankedPool) : rankedPool,
            max,
            { maxPortalFraction: 0.28 }
          );
        }
        const pageReady = pageItems.length >= max || feedExhausted;
        if (pageReady) break;
        if (feedCursor && pageItems.length === 0 && !feedExhausted) continue;
      }

      scanned = rawScanned;
      if (!feedCursor && offset > 0) pageItems = pageItems.slice(offset);
      items = pageItems;
      source = "showcase_listable";
    } else {
      const fetchWindow = Math.min(500, max * 8 + (feedCursor ? 120 : offset + max));
      const storedRows = !cp
        ? await cachedNationalStoredCards(fetchWindow)
        : await mergeEscaparateRows(supabase, cp, fetchWindow, listableReady);
      items = storedRows.map((r) => rowToCard(r));
      scanned = storedRows.length;

      const seen = new Set(items.map((r) => r.id));
      const need = fetchWindow - items.length;
      if (need > 0) {
        const browseRows = await loadNationalBrowseRows(supabase, {
          cp,
          limit: need + 80,
          offset: 0,
          preferThumbnail: true,
          listableColumnReady: listableReady,
        });
        const browseCards = browseRows
          .map((r) => ({ row: r, card: rowToCard(r), sort: scoreBrowseRow(r) }))
          .sort((a, b) => b.sort - a.sort)
          .map((x) => x.card);
        const diversified = diversifyByPostalPrefix(browseCards, need + 40);
        for (const card of diversified) {
          if (seen.has(card.id)) continue;
          items.push(card);
          seen.add(card.id);
          if (items.length >= fetchWindow) break;
        }
        if (items.length > storedRows.length) source = "national";
      }

      if (items.length < Math.min(40, fetchWindow)) {
        const esc = await loadNationalEscaparate(supabase, cp, fetchWindow, listableReady);
        for (const e of esc) {
          if (seen.has(e.id)) continue;
          items.push(e);
          seen.add(e.id);
          if (items.length >= fetchWindow) break;
        }
        if (esc.length) source = "escaparate";
      }

      if (items.length < Math.min(20, fetchWindow)) {
        const fb = await loadFallback(supabase, cp, fetchWindow, listableReady);
        for (const e of fb) {
          if (seen.has(e.id)) continue;
          items.push(e);
          seen.add(e.id);
          if (items.length >= fetchWindow) break;
        }
        source = "fallback";
      }

      if (storedRows.length >= ESCAPARATE_MIN_STORED && source === "national") {
        source = "stored";
      }

      {
        const needPolicy = items.some(
          (c) => cardHasSyncedEngineV2(c) || isEngineV2Active()
        );
        const analysisMap =
          needPolicy && items.length
            ? await loadAnalysisByListingIds(
                items
                  .filter((c) => isEngineV2Active() && !cardHasSyncedEngineV2(c))
                  .map((c) => c.id)
              )
            : new Map();
        items = rankEscaparateCards(
          items.map((c) => {
            if (!needPolicy) return c;
            if (!cardHasSyncedEngineV2(c) && !isEngineV2Active()) return c;
            return applyV2FeedPolicy(c, analysisMap.get(c.id));
          })
        );
      }

      let rankedPool = dedupeFeedCards(items);
      rankedPool.sort(compareFeedRank);
      if (feedCursor) {
        rankedPool = rankedPool.filter((c) =>
          rowAfterFeedCursor({ score: c.score, id: c.id }, feedCursor)
        );
      } else if (offset > 0) {
        rankedPool = rankedPool.slice(offset);
      }
      items = capFeedByCityAndPortal(rankedPool, max);
    }

    const itemsWithThumbs = items.map((c) => ({
      ...c,
      lng: c.lng ?? null,
      lat: c.lat ?? null,
      thumbnail_url: c.thumbnailUrl ?? null,
    }));
    const packaged = await packageFeedItems(itemsWithThumbs, ent);
    if (withPins) await attachPins(supabase, packaged.items);

    const last = packaged.items.at(-1);
    const pageFull = packaged.items.length >= max;
    const moreInCatalog =
      listableReady &&
      catalogListableTotal != null &&
      catalogListableTotal > packaged.items.length;
    const morePagesListable =
      listableReady &&
      packaged.items.length > 0 &&
      (pageFull || !feedExhausted || moreInCatalog);
    const morePagesLegacy = !listableReady && pageFull;
    const lastRankScore =
      last != null
        ? listableReady
          ? (last.score ?? -1)
          : ((oppScoreById.get(last.id) ?? last.score ?? -1) as number)
        : -1;
    const nextCursor =
      last && (morePagesListable || morePagesLegacy)
        ? encodeFeedCursor({ score: lastRankScore, id: last.id })
        : null;

    const res = NextResponse.json({
      items: packaged.items,
      totalQualified:
        catalogListableTotal != null ? catalogListableTotal : Math.max(items.length, scanned),
      scanned,
      catalogListableTotal,
      source,
      cp: cp ?? null,
      offset: feedCursor ? 0 : offset,
      cursor: feedCursor ? cursorRaw : null,
      nextCursor,
      hasMore: Boolean(nextCursor),
      preview: ent.previewMode,
      plan: ent.planId,
      showcaseLimit: ent.showcaseLimit,
      hiddenByPlan: packaged.hiddenByPlan,
      engineV2Preview: isEngineV2Preview(),
      listableColumnReady,
      listableFilterActive: listableReady,
    });
    applyCdnCacheHeaders(res, cacheControlForCatalogFeed(req, ent.canViewSourcePortal), {
      varyCookie: true,
    });
    return res;
  } catch (e) {
    const message = dbErrorFromUnknown(e);
    if (isLikelyUnreachable(message)) {
      const probe = await probeSupabase();
      return NextResponse.json(unreachableSupabasePayload(probe), { status: 503 });
    }
    return NextResponse.json(
      { error: publicDbError("api/opportunities", message), code: "DB" },
      { status: 500 }
    );
  }
}
