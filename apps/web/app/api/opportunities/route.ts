import { cleanListingTitle } from "@/lib/listing/display-title";
import { grossRoiForDisplay } from "@/lib/listing/display-roi";
import { buildSummariesBatch } from "@/lib/listing/build-summaries-batch";
import type { ListingSummary } from "@/lib/listing/summary-types";
import {
  listingWithinFreshWindow,
  OPPORTUNITY_FEED_DEFAULTS,
  qualifiesAsOpportunity,
  quickOpportunityCandidate,
} from "@/lib/listing/opportunity-qualify";
import { resolveListingGrossRoiPct } from "@/lib/listing/gross-roi";
import { resolveRentEstMonthly } from "@/lib/listing/rent-est";
import { hasSanePricePerSqm, hasSaneSalePrice, SALE_PRICE_CEILING, SALE_PRICE_FLOOR } from "@/lib/listing/price-sanity";
import { isResidentialPropertyKind } from "@/lib/listing/residential-kind";
import { resolveListingSqm } from "@/lib/listing/resolve-sqm";
import { cachedOpportunityFeed, cachedOpportunityCount } from "@/lib/listing/opportunity-feed-cache";
import {
  feedFiltersFromParams,
  hasServerFeedFilters,
  matchesRoiFilter,
  matchesServerFeedFilters,
  serverFiltersKey,
  type ServerFeedFilters,
} from "@/lib/listing/feed-filters-server";
import {
  dbErrorFromUnknown,
  ensureSupabaseReachable,
  isLikelyUnreachable,
  publicDbError,
  unreachableSupabasePayload,
} from "@/lib/ops/db-api-errors";
import { probeSupabase } from "@/lib/ops/verify-supabase";
import { getDbClient, requireAppUser } from "@/lib/supabase/request-client";
import { NextRequest, NextResponse } from "next/server";

const RETURN_LIMIT = 120;
const LEGACY_CANDIDATE_LIMIT = 350;

/**
 * Cuota mínima por portal cuando hay filtro de portales. Sin esto, un portal con
 * inventario abundante (Hipoges) copaba el pool y los demás salían en 0 resultados,
 * que el usuario percibe como «filtro roto».
 */
const PORTAL_QUOTA = 60;

const LISTING_SELECT = `
  id, title, price, sqm, city, postal_code, ccaa, source_portal, source_url,
  thumbnail_url, bedrooms, bathrooms, scraped_at, property_kind,
  is_opportunity, opportunity_score, opportunity_discount_pct, opportunity_valuation_mid,
  opportunity_computed_at,
  listing_investment ( rent_est, roi_gross, rent_confidence, comparables_count )
`;

type Inv = {
  rent_est: number | null;
  roi_gross: number | null;
  rent_confidence: string | null;
  comparables_count: number;
};

function invRow(raw: unknown): Inv | null {
  if (Array.isArray(raw)) return (raw[0] as Inv) ?? null;
  return (raw as Inv) ?? null;
}

function rowToItem(r: Record<string, unknown>, summary: ListingSummary) {
  return {
    id: r.id as string,
    title: cleanListingTitle(r.title as string, r.property_kind as string | null),
    city: r.city as string | null,
    postalCode: r.postal_code as string | null,
    price: Number(r.price),
    sqm: resolveListingSqm(r.sqm as number | null, r.title as string | null),
    bedrooms: r.bedrooms as number | null,
    bathrooms: r.bathrooms as number | null,
    sourcePortal: r.source_portal as string | null,
    sourceUrl: r.source_url as string | null,
    thumbnailUrl: r.thumbnail_url as string | null,
    scrapedAt: r.scraped_at as string | null,
    lng: null as number | null,
    lat: null as number | null,
    roi:
      grossRoiForDisplay(
        summary.roi.grossRoiPct,
        summary.roi.rentConfidence,
        summary.roi.comparablesCount,
        summary.roi.rentBasis ?? null
      ) ?? summary.roi.grossRoiPct,
    rentEst: summary.roi.rentEstMonthly,
    rentConfidence: summary.roi.rentConfidence,
    isOpportunity: true as const,
    opportunity: summary.opportunity,
    summary,
    computedAt: (r.opportunity_computed_at as string | null) ?? null,
  };
}

function interleaveByPortal<T extends { sourcePortal: string | null }>(items: T[], max: number): T[] {
  const buckets = new Map<string, T[]>();
  for (const it of items) {
    const k = it.sourcePortal ?? "otros";
    const list = buckets.get(k) ?? [];
    list.push(it);
    buckets.set(k, list);
  }
  const out: T[] = [];
  let progressed = true;
  while (out.length < max && progressed) {
    progressed = false;
    for (const list of buckets.values()) {
      const next = list.shift();
      if (!next) continue;
      out.push(next);
      progressed = true;
      if (out.length >= max) break;
    }
  }
  return out;
}

async function attachPins(
  supabase: Awaited<ReturnType<typeof getDbClient>>,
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

function rowForSummary(r: Record<string, unknown>) {
  const inv = invRow(r.listing_investment);
  return {
    id: r.id as string,
    price: Number(r.price),
    sqm: resolveListingSqm(r.sqm as number | null, r.title as string | null),
    title: r.title as string | null,
    bedrooms: r.bedrooms as number | null,
    postal_code: r.postal_code as string | null,
    city: r.city as string | null,
    ccaa: r.ccaa as string | null,
    source_portal: r.source_portal as string | null,
    source_url: r.source_url as string | null,
    scraped_at: r.scraped_at as string | null,
    listing_investment: inv
      ? {
          rent_est: inv.rent_est != null ? Number(inv.rent_est) : null,
          roi_gross: inv.roi_gross != null ? Number(inv.roi_gross) : null,
          rent_confidence: inv.rent_confidence,
          comparables_count: Number(inv.comparables_count ?? 0),
        }
      : null,
  };
}

async function loadFromStoredFlags(
  supabase: Awaited<ReturnType<typeof getDbClient>>,
  cp: string | undefined,
  max: number,
  filters: ServerFeedFilters = {}
) {
  const freshSince = new Date(
    Date.now() - OPPORTUNITY_FEED_DEFAULTS.maxScrapedAgeDays * 86400000
  ).toISOString();

  // Se pide un pool amplio y se filtra ANTES de recortar a `max`: si se recortara
  // primero, un filtro válido (p. ej. ≤ 90 k€ de Solvia) podía devolver 0 resultados.
  const poolSize = Math.min(2000, Math.max(600, max * 8));

  const baseQuery = () => {
    let q = supabase
      .from("listings")
      .select(LISTING_SELECT)
      .eq("status", "active")
      .eq("operation", "sale")
      .eq("is_opportunity", true)
      .gte("price", SALE_PRICE_FLOOR)
      .lte("price", SALE_PRICE_CEILING)
      .gte("scraped_at", freshSince)
      .order("scraped_at", { ascending: false });
    if (cp?.length === 5) q = q.eq("postal_code", cp);
    return q;
  };

  let rows: Record<string, unknown>[] = [];
  const portalFilter = filters.sourcePortals;
  if (portalFilter?.length) {
    // Una consulta por portal con cuota: cada portal aporta hasta PORTAL_QUOTA.
    const perPortal = Math.max(PORTAL_QUOTA, Math.ceil(poolSize / portalFilter.length));
    const batches = await Promise.all(
      portalFilter.map(async (portal) => {
        const { data, error } = await baseQuery().eq("source_portal", portal).limit(perPortal);
        if (error) throw error;
        return (data ?? []) as Record<string, unknown>[];
      })
    );
    rows = batches.flat();
  } else {
    const { data, error } = await baseQuery().limit(poolSize);
    if (error) throw error;
    rows = (data ?? []) as Record<string, unknown>[];
  }

  const residential = rows.filter((r) => {
    if (!isResidentialPropertyKind(r.property_kind as string | null)) return false;
    if (!listingWithinFreshWindow(r.scraped_at as string | null)) return false;
    const price = Number(r.price);
    if (!hasSaneSalePrice(price)) return false;
    if (!hasSanePricePerSqm(price, resolveListingSqm(r.sqm as number | null, r.title as string | null))) {
      return false;
    }
    return matchesServerFeedFilters(
      {
        price,
        sqm: r.sqm as number | null,
        bedrooms: r.bedrooms as number | null,
        bathrooms: r.bathrooms as number | null,
        source_portal: r.source_portal as string | null,
        scraped_at: r.scraped_at as string | null,
      },
      filters
    );
  });

  if (!residential.length) {
    return { items: [], totalQualified: 0, scanned: 0, source: "stored" as const };
  }

  const forSummary = residential.map((r) => rowForSummary(r as Record<string, unknown>));
  const summaries = await buildSummariesBatch(supabase, forSummary);

  const items = [];
  for (const row of forSummary) {
    const summary = summaries[row.id];
    if (!summary) continue;
    const roi =
      grossRoiForDisplay(
        summary.roi.grossRoiPct,
        summary.roi.rentConfidence,
        summary.roi.comparablesCount
      ) ?? summary.roi.grossRoiPct;
    if (!matchesRoiFilter(roi, filters)) continue;
    if (!qualifiesAsOpportunity(summary.opportunity, roi, row.price)) continue;
    const r = residential.find((x) => x.id === row.id)!;
    items.push(rowToItem(r as Record<string, unknown>, summary));
  }

  items.sort((a, b) => {
    const ta = Date.parse(a.scrapedAt ?? "") || 0;
    const tb = Date.parse(b.scrapedAt ?? "") || 0;
    if (tb !== ta) return tb - ta;
    return (b.summary.opportunity.opportunityScore ?? 0) - (a.summary.opportunity.opportunityScore ?? 0);
  });

  // Cuota por portal: reparte el resultado para que ningún portal quede fuera
  // aunque otro tenga mucho más inventario reciente.
  const slice = portalFilter?.length ? interleaveByPortal(items, max) : items.slice(0, max);
  await attachPins(supabase, slice);

  return {
    items: slice,
    totalQualified: Math.max(items.length, residential.length),
    scanned: residential.length,
    source: "stored" as const,
  };
}

/** Contador del catálogo en ms: no depende de summaries ni pins. */
async function countCatalog(
  supabase: Awaited<ReturnType<typeof getDbClient>>,
  cp: string | undefined
) {
  const freshSince = new Date(
    Date.now() - OPPORTUNITY_FEED_DEFAULTS.maxScrapedAgeDays * 86400000
  ).toISOString();
  let q = supabase
    .from("listings")
    .select("id", { count: "exact", head: true })
    .eq("status", "active")
    .eq("operation", "sale")
    .eq("is_opportunity", true)
    .gte("price", SALE_PRICE_FLOOR)
    .lte("price", SALE_PRICE_CEILING)
    .gte("scraped_at", freshSince);
  if (cp?.length === 5) q = q.eq("postal_code", cp);
  try {
    const { count } = await q;
    return count ?? 0;
  } catch {
    return 0;
  }
}

/** Fallback si la migración/job aún no corrieron en prod. */
async function loadLegacyCompute(
  supabase: Awaited<ReturnType<typeof getDbClient>>,
  cp: string | undefined,
  max: number
) {
  const freshSince = new Date(
    Date.now() - OPPORTUNITY_FEED_DEFAULTS.maxScrapedAgeDays * 86400000
  ).toISOString();

  let q = supabase
    .from("listings")
    .select(LISTING_SELECT)
    .eq("status", "active")
    .gte("scraped_at", freshSince)
    .order("scraped_at", { ascending: false })
    .limit(LEGACY_CANDIDATE_LIMIT);

  if (cp?.length === 5) q = q.eq("postal_code", cp);

  const { data: rows, error } = await q;
  if (error) throw error;

  const residential = (rows ?? []).filter((r) => {
    if (!isResidentialPropertyKind(r.property_kind as string | null)) return false;
    const price = Number(r.price);
    if (!hasSaneSalePrice(price)) return false;
    return hasSanePricePerSqm(price, resolveListingSqm(r.sqm as number | null, r.title as string | null));
  });

  const candidates = residential.filter((r) => {
    const inv = invRow(r.listing_investment);
    const rent = resolveRentEstMonthly(Number(r.price), inv?.rent_est ?? null);
    const roi = resolveListingGrossRoiPct(Number(r.price), rent, inv?.roi_gross ?? null);
    return quickOpportunityCandidate({
      roiGross: roi,
      sourcePortal: r.source_portal as string,
      price: Number(r.price),
    });
  });

  const pool = candidates.length >= 12 ? candidates : residential.slice(0, 120);

  const forSummary = pool.map((r) => {
    const inv = invRow(r.listing_investment);
    return {
      id: r.id as string,
      price: Number(r.price),
      sqm: resolveListingSqm(r.sqm as number | null, r.title as string | null),
      title: r.title as string | null,
      bedrooms: r.bedrooms as number | null,
      postal_code: r.postal_code as string | null,
      city: r.city as string | null,
      ccaa: r.ccaa as string | null,
      source_portal: r.source_portal as string | null,
      source_url: r.source_url as string | null,
      scraped_at: r.scraped_at as string | null,
      listing_investment: inv
        ? {
            rent_est: inv.rent_est != null ? Number(inv.rent_est) : null,
            roi_gross: inv.roi_gross != null ? Number(inv.roi_gross) : null,
            rent_confidence: inv.rent_confidence,
            comparables_count: Number(inv.comparables_count ?? 0),
          }
        : null,
    };
  });

  const summaries = await buildSummariesBatch(supabase, forSummary);
  const items = [];
  for (const row of forSummary) {
    const summary = summaries[row.id];
    const opp = summary?.opportunity;
    const roi = summary?.roi.grossRoiPct ?? null;
    if (!opp || !qualifiesAsOpportunity(opp, roi, row.price)) continue;
    const r = pool.find((x) => x.id === row.id)!;
    items.push(rowToItem(r as Record<string, unknown>, summary));
  }

  items.sort((a, b) => (b.opportunity.opportunityScore ?? 0) - (a.opportunity.opportunityScore ?? 0));
  const slice = items.slice(0, max);
  await attachPins(supabase, slice);

  return {
    items: slice,
    totalQualified: Math.max(items.length, pool.length),
    scanned: pool.length,
    source: "computed" as const,
  };
}

export async function GET(req: NextRequest) {
  const auth = await requireAppUser();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error, code: "AUTH" }, { status: auth.status });
  }

  const reach = await ensureSupabaseReachable();
  if (!reach.ok) {
    return NextResponse.json(reach.body, { status: reach.status });
  }

  const supabase = await getDbClient();
  const p = req.nextUrl.searchParams;
  const cp = p.get("cp")?.replace(/\D/g, "").slice(0, 5);
  const max = Math.min(Number(p.get("limit") ?? RETURN_LIMIT), 500);
  const forceCompute = p.get("legacy") === "1";
  const filters = feedFiltersFromParams(p);
  const filtered = hasServerFeedFilters(filters);

  try {
    if (!forceCompute) {
      const key = `feed:${cp ?? "es"}:${max}:${filtered ? serverFiltersKey(filters) : "all"}`;
      const stored = await cachedOpportunityFeed(key, () =>
        loadFromStoredFlags(supabase, cp, max, filters)
      );
      if (stored.items.length > 0) {
        const total = filtered
          ? stored.totalQualified
          : await cachedOpportunityCount(`count:${cp ?? "es"}`, () => countCatalog(supabase, cp));
        return NextResponse.json(
          {
            ...stored,
            totalQualified: Math.max(total, stored.items.length),
            cp: cp ?? null,
            generatedAt: new Date().toISOString(),
          },
          { headers: { "Cache-Control": "private, max-age=30, stale-while-revalidate=120" } }
        );
      }
    }

    const legacyKey = `legacy:${cp ?? "es"}:${max}`;
    const legacy = await cachedOpportunityFeed(legacyKey, () => loadLegacyCompute(supabase, cp, max));
    return NextResponse.json(
      { ...legacy, cp: cp ?? null, generatedAt: new Date().toISOString() },
      { headers: { "Cache-Control": "private, max-age=30, stale-while-revalidate=120" } }
    );
  } catch (e) {
    const message = dbErrorFromUnknown(e);
    if (message.includes("is_opportunity") || message.includes("opportunity_score")) {
      const legacy = await loadLegacyCompute(supabase, cp, max);
      return NextResponse.json({ ...legacy, cp: cp ?? null, source: "computed" });
    }
    if (isLikelyUnreachable(message)) {
      const probe = await probeSupabase();
      return NextResponse.json(unreachableSupabasePayload(probe), { status: 503 });
    }
    return NextResponse.json({ error: publicDbError("api/opportunities", message), code: "DB" }, { status: 500 });
  }
}
