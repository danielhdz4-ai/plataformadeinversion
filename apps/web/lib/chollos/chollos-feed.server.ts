import { cleanListingTitle } from "@/lib/listing/display-title";
import { publicRentRoiFromListingRecord } from "@/lib/listing/get-listing-public-view";
import { resolveListingSqm } from "@/lib/listing/resolve-sqm";
import { diversifyByPostalPrefix } from "@/lib/listing/national-browse-feed";
import { dedupeBySignature } from "@/lib/listing/feed-dedupe";
import { listingWithinFreshWindow } from "@/lib/listing/opportunity-qualify";
import { listingIdsInZone } from "@/lib/opportunities/load-zone-feed.server";
import type { getDbClient } from "@/lib/supabase/request-client";
import {
  CHOLLOS_MAX_AGE_DAYS,
  CHOLLOS_PRICE_MAX_CEILING,
  CHOLLOS_PRICE_MAX_DEFAULT,
  CHOLLOS_PRICE_MIN_DEFAULT,
  qualifiesAsChollo,
  scoreCholloRow,
  type CholloStrategy,
} from "@/lib/chollos/chollos-qualify";
import {
  countPortalRoundPrices,
  isPriceSuspect,
  PLACEHOLDER_ROUND_PRICES,
  portalPriceRepeatCount,
} from "@/lib/listing/price-suspect";
import {
  displayDiscountFromShowcaseRow,
  displayRoiFromShowcaseRow,
  passesShowcaseSurfacePolicy,
} from "@/lib/listing/showcase-surface-policy";
import { loadVerifiedShowcaseSurfaceRows } from "@/lib/opportunities/load-verified-showcase-surface.server";
import type { FeedShowcaseRow } from "@/lib/opportunities/feed-showcase-row";
import { FEED_LIMIT_MAX } from "@/lib/api/parse-feed-limit";

type Row = Record<string, unknown>;

const LISTING_SELECT = `
  id, title, price, sqm, city, postal_code, ccaa, source_portal, source_url,
  thumbnail_url, bedrooms, bathrooms, scraped_at, property_kind,
  opportunity_score,
  opportunity_discount_pct,
  opportunity_discount_verified,
  listing_investment ( rent_est, roi_gross, rent_confidence, comparables_count )
`;

function freshSinceIso(days: number = CHOLLOS_MAX_AGE_DAYS) {
  return new Date(Date.now() - days * 86400000).toISOString();
}

function invRow(raw: unknown) {
  if (Array.isArray(raw)) return raw[0] ?? null;
  return raw ?? null;
}

export function rowToCholloCard(
  r: Row,
  suspectCtx?: { portalPriceRepeatCount?: number }
) {
  const price = Number(r.price);
  const sqm = resolveListingSqm(r.sqm as number | null, r.title as string | null);
  const inv = invRow(r.listing_investment);
  const { roi, rentEst: rent } = publicRentRoiFromListingRecord(r);
  const discount =
    r.opportunity_discount_pct != null ? Number(r.opportunity_discount_pct) : null;

  return {
    id: r.id as string,
    title: cleanListingTitle(r.title as string, r.property_kind as string | null),
    city: r.city as string | null,
    postalCode: r.postal_code as string | null,
    ccaa: r.ccaa as string | null,
    price,
    sqm,
    bedrooms: r.bedrooms as number | null,
    bathrooms: r.bathrooms as number | null,
    sourcePortal: r.source_portal as string | null,
    sourceUrl: r.source_url as string | null,
    thumbnailUrl: r.thumbnail_url as string | null,
    scrapedAt: r.scraped_at as string | null,
    roi,
    rentEst: rent,
    rentConfidence: (inv?.rent_confidence as string | null) ?? null,
    discountPct: discount,
    pricePerSqm: sqm && sqm > 0 ? Math.round((price / sqm) * 10) / 10 : null,
    priceSuspect: isPriceSuspect({
      price,
      sqm,
      portalPriceRepeatCount: suspectCtx?.portalPriceRepeatCount,
    }),
    lng: null as number | null,
    lat: null as number | null,
  };
}

function showcaseRowToCholloListingRow(r: FeedShowcaseRow): Row {
  const roi = displayRoiFromShowcaseRow(r);
  return {
    id: r.listing_id,
    title: r.title,
    price: r.price,
    sqm: r.sqm,
    city: r.city,
    postal_code: r.postal_code,
    ccaa: null,
    source_portal: r.source_portal,
    source_url: r.source_url,
    thumbnail_url: r.thumbnail_url,
    bedrooms: r.bedrooms,
    bathrooms: r.bathrooms,
    scraped_at: r.scraped_at,
    property_kind: r.property_kind,
    opportunity_score: r.score ?? r.engine_score,
    opportunity_discount_pct: displayDiscountFromShowcaseRow(r) ?? r.discount_pct,
    opportunity_discount_verified: true,
    listing_investment: {
      rent_est: r.rent_est,
      roi_gross: roi,
      rent_confidence: r.rent_confidence,
      comparables_count: r.comparables_count ?? 0,
    },
  };
}

let cachedShowcaseCholloBase: FeedShowcaseRow[] | null = null;
let cachedShowcaseCholloAt = 0;
const SHOWCASE_CHOLLO_CACHE_MS = 60_000;

async function loadShowcaseCholloBase(): Promise<FeedShowcaseRow[]> {
  const now = Date.now();
  if (cachedShowcaseCholloBase && now - cachedShowcaseCholloAt < SHOWCASE_CHOLLO_CACHE_MS) {
    return cachedShowcaseCholloBase;
  }
  const rows = await loadVerifiedShowcaseSurfaceRows({ maxRows: 800 });
  cachedShowcaseCholloBase = rows;
  cachedShowcaseCholloAt = now;
  return rows;
}

export async function queryChollosRows(
  _supabase: Awaited<ReturnType<typeof getDbClient>>,
  opts: {
    cp?: string;
    city?: string;
    ccaa?: string;
    priceMin: number;
    priceMax: number;
    maxAgeDays?: number;
    fetchCap: number;
    offset?: number;
    listableColumnReady?: boolean;
  }
): Promise<Row[]> {
  void opts.listableColumnReady;
  const maxAge = opts.maxAgeDays ?? CHOLLOS_MAX_AGE_DAYS;
  const offset = Math.max(0, opts.offset ?? 0);
  const priceFloor = Math.max(CHOLLOS_PRICE_MIN_DEFAULT, opts.priceMin);
  const priceCeil = Math.min(CHOLLOS_PRICE_MAX_CEILING, opts.priceMax);
  const freshCut = Date.parse(freshSinceIso(maxAge));

  const base = await loadShowcaseCholloBase();
  const filtered = base
    .filter((r) => {
      const price = Number(r.price);
      if (price < priceFloor || price > priceCeil) return false;
      if (r.source_portal === "demo") return false;
      if (opts.cp?.length === 5 && r.postal_code !== opts.cp) return false;
      if (opts.city?.trim()) {
        const city = (r.city ?? "").toLowerCase();
        if (!city.includes(opts.city.trim().toLowerCase())) return false;
      }
      if (opts.ccaa) return false;
      if (r.scraped_at) {
        const t = Date.parse(r.scraped_at);
        if (Number.isFinite(t) && t < freshCut) return false;
      }
      for (const bad of PLACEHOLDER_ROUND_PRICES) {
        if (priceFloor <= bad && price === bad) return false;
      }
      return passesShowcaseSurfacePolicy(r);
    })
    .map(showcaseRowToCholloListingRow);

  filtered.sort((a, b) => {
    const ta = Date.parse(String(a.scraped_at ?? ""));
    const tb = Date.parse(String(b.scraped_at ?? ""));
    return (Number.isFinite(tb) ? tb : 0) - (Number.isFinite(ta) ? ta : 0);
  });

  return filtered.slice(offset, offset + opts.fetchCap);
}

export async function loadNationalChollosFeed(
  supabase: Awaited<ReturnType<typeof getDbClient>>,
  opts: {
    limit: number;
    offset?: number;
    cp?: string;
    city?: string;
    ccaa?: string;
    priceMin?: number;
    priceMax?: number;
    strategy?: CholloStrategy;
    listableColumnReady?: boolean;
  }
) {
  const limit = Math.min(FEED_LIMIT_MAX, Math.max(12, opts.limit));
  const offset = Math.max(0, opts.offset ?? 0);
  const priceMin = opts.priceMin ?? CHOLLOS_PRICE_MIN_DEFAULT;
  const priceMax = opts.priceMax ?? CHOLLOS_PRICE_MAX_DEFAULT;
  const strategy = opts.strategy ?? "any";

  let scanOffset = offset;
  let lastPageFull = false;
  const ranked: {
    card: ReturnType<typeof rowToCholloCard> & { score: number | null; cholloScore: number };
    sort: number;
  }[] = [];
  const maxPages = 6;
  const pageSize = Math.min(800, Math.max(400, limit * 8));

  for (let page = 0; page < maxPages && ranked.length < limit + 40; page++) {
    const rows = await queryChollosRows(supabase, {
      cp: opts.cp,
      city: opts.city,
      ccaa: opts.ccaa,
      priceMin,
      priceMax,
      fetchCap: pageSize,
      offset: scanOffset,
      listableColumnReady: opts.listableColumnReady,
    });
    if (!rows.length) {
      lastPageFull = false;
      break;
    }
    lastPageFull = rows.length >= pageSize;
    scanOffset += rows.length;

    const portalCounts = countPortalRoundPrices(
      rows.map((r) => ({
        price: Number(r.price),
        source_portal: r.source_portal as string | null,
      }))
    );

    const batch = rows
      .map((r) => {
        const repeats = portalPriceRepeatCount(
          portalCounts,
          Number(r.price),
          r.source_portal as string | null
        );
        const card = rowToCholloCard(r, { portalPriceRepeatCount: repeats });
        if (card.roi == null) return null;
        const candidate = {
          price: card.price,
          sqm: card.sqm,
          roiGross: card.roi,
          discountPct: card.discountPct,
          scrapedAt: card.scrapedAt,
          title: card.title,
          propertyKind: r.property_kind as string | null,
          priceSuspect: card.priceSuspect,
          score: r.opportunity_score != null ? Number(r.opportunity_score) : null,
          discountVerified: Boolean(r.opportunity_discount_verified),
        };
        if (!qualifiesAsChollo(candidate, { priceMin, priceMax })) return null;
        const cholloScore = scoreCholloRow(candidate, strategy);
        // `score` que expone la API debe ser el score de oportunidad G2 (≥ 60), no el ranking
        // interno de chollos (que puede ser 32-62). El cholloScore queda solo como orden.
        return { card: { ...card, score: candidate.score ?? null, cholloScore }, sort: cholloScore };
      })
      .filter((x): x is NonNullable<typeof x> => x != null);

    const seen = new Set(ranked.map((x) => x.card.id));
    for (const row of batch) {
      if (seen.has(row.card.id)) continue;
      seen.add(row.card.id);
      ranked.push(row);
    }
    if (rows.length < pageSize) break;
  }

  ranked.sort((a, b) => b.sort - a.sort || a.card.price - b.card.price);

  const diversified = diversifyByPostalPrefix(
    ranked.map((x) => x.card),
    limit + 20
  );
  // Deduplicado final por id + firma inmueble (ciudad, precio, m², dormitorios):
  // evita el mismo piso republicado por otro portal con título distinto.
  const seenIds = new Set<string>();
  const uniqueById = diversified.filter((c) => {
    if (seenIds.has(c.id)) return false;
    seenIds.add(c.id);
    return true;
  });
  const unique = dedupeBySignature(uniqueById);
  const page = unique.slice(0, limit);

  const hasMore = lastPageFull || ranked.length > limit;
  return {
    items: page,
    totalQualified: ranked.length,
    hasMore,
    nextScanOffset: scanOffset,
  };
}

export async function loadChollosZoneFeed(
  supabase: Awaited<ReturnType<typeof getDbClient>>,
  opts: {
    lat: number;
    lng: number;
    cp: string;
    radiusM: number;
    limit: number;
    offset?: number;
    maxAgeDays?: number;
    priceMin?: number;
    priceMax?: number;
    strategy?: CholloStrategy;
  }
) {
  const maxAgeDays = opts.maxAgeDays ?? CHOLLOS_MAX_AGE_DAYS;
  const offset = Math.max(0, opts.offset ?? 0);
  const priceMin = opts.priceMin ?? CHOLLOS_PRICE_MIN_DEFAULT;
  const priceMax = opts.priceMax ?? CHOLLOS_PRICE_MAX_DEFAULT;
  const strategy = opts.strategy ?? "any";

  const rpcRows = await listingIdsInZone(
    supabase,
    opts.lat,
    opts.lng,
    opts.cp,
    opts.radiusM,
    Math.min(800, Math.max(opts.limit * 4, 200))
  );

  const pinById = new Map(rpcRows.map((r) => [r.id, { lng: r.lng, lat: r.lat }]));
  const idSet = new Set(rpcRows.map((r) => r.id));
  if (!idSet.size) {
    return {
      items: [],
      totalInZone: 0,
      hasMore: false,
      nextOffset: 0,
      radiusM: opts.radiusM,
    };
  }

  const base = await loadShowcaseCholloBase();
  const rows = base
    .filter((r) => idSet.has(r.listing_id))
    .map(showcaseRowToCholloListingRow)
    .filter((r) => {
      if (!listingWithinFreshWindow(r.scraped_at as string | null, maxAgeDays)) return false;
      const price = Number(r.price);
      return price >= priceMin && price <= priceMax;
    });
  const residential = rows;

  const items = [];
  const portalCounts = countPortalRoundPrices(
    residential.map((r) => ({
      price: Number(r.price),
      source_portal: r.source_portal as string | null,
    }))
  );

  for (const r of residential) {
    const repeats = portalPriceRepeatCount(
      portalCounts,
      Number(r.price),
      r.source_portal as string | null
    );
    const card = rowToCholloCard(r, { portalPriceRepeatCount: repeats });
    const candidate = {
      price: card.price,
      sqm: card.sqm,
      roiGross: card.roi,
      discountPct: card.discountPct,
      scrapedAt: card.scrapedAt,
      title: card.title,
      propertyKind: r.property_kind as string | null,
      priceSuspect: card.priceSuspect,
      score: r.opportunity_score != null ? Number(r.opportunity_score) : null,
      discountVerified: Boolean(r.opportunity_discount_verified),
    };
    if (!qualifiesAsChollo(candidate, { priceMin, priceMax })) continue;
    const pin = pinById.get(r.id as string);
    const cholloScore = scoreCholloRow(candidate, strategy);
    items.push({
      ...card,
      score: candidate.score ?? null,
      cholloScore,
      lng: pin?.lng ?? null,
      lat: pin?.lat ?? null,
    });
  }

  items.sort((a, b) => (b.cholloScore ?? 0) - (a.cholloScore ?? 0) || a.price - b.price);
  const page = items.slice(offset, offset + opts.limit);

  return {
    items: page,
    totalInZone: items.length,
    hasMore: offset + opts.limit < items.length,
    nextOffset: offset + page.length,
    radiusM: opts.radiusM,
  };
}