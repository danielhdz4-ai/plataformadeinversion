import { cleanListingTitle } from "@/lib/listing/display-title";
import { publicRentRoiFromListingRecord } from "@/lib/listing/get-listing-public-view";
import { isResidentialPropertyKind } from "@/lib/listing/residential-kind";
import { resolveListingSqm } from "@/lib/listing/resolve-sqm";
import { diversifyByPostalPrefix } from "@/lib/listing/national-browse-feed";
import { dedupeBySignature } from "@/lib/listing/feed-dedupe";
import { listingWithinFreshWindow } from "@/lib/listing/opportunity-qualify";
import { fetchListingRowsInChunks } from "@/lib/supabase/fetch-in-chunks";
import { listingIdsInZone } from "@/lib/opportunities/load-zone-feed.server";
import type { getDbClient } from "@/lib/supabase/request-client";
import {
  CHOLLOS_MAX_AGE_DAYS,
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
import { withListableFilter } from "@/lib/listing/listable-column-ready";
import { hasTrustworthyRentBasis } from "@/lib/listing/trustworthy-rent";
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

export async function queryChollosRows(
  supabase: Awaited<ReturnType<typeof getDbClient>>,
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
  const maxAge = opts.maxAgeDays ?? CHOLLOS_MAX_AGE_DAYS;
  const offset = Math.max(0, opts.offset ?? 0);
  const priceFloor = Math.max(CHOLLOS_PRICE_MIN_DEFAULT, opts.priceMin);
  let q = supabase
    .from("listings")
    .select(LISTING_SELECT)
    .eq("status", "active")
    .eq("operation", "sale");
  q = withListableFilter(q, opts.listableColumnReady === true);
  q = q.gte("scraped_at", freshSinceIso(maxAge))
    .gte("price", priceFloor)
    .lte("price", Math.min(CHOLLOS_PRICE_MAX_DEFAULT, opts.priceMax))
    .neq("source_portal", "demo")
    // Chollos: solo verificados G2 con score ≥ 60 — filtra en SQL para que el orden por
    // scraped_at no deje fuera del scan a los válidos más antiguos (antes solo 6 de 23).
    .eq("opportunity_discount_verified", true)
    .gte("opportunity_score", 60)
    .order("scraped_at", { ascending: false })
    .range(offset, offset + opts.fetchCap - 1);

  for (const bad of PLACEHOLDER_ROUND_PRICES) {
    if (priceFloor <= bad) q = q.neq("price", bad);
  }

  if (opts.cp?.length === 5) q = q.eq("postal_code", opts.cp);
  if (opts.ccaa) q = q.eq("ccaa", opts.ccaa);
  if (opts.city?.trim()) q = q.ilike("city", `%${opts.city.trim()}%`);

  const { data, error } = await q;
  if (error) throw error;
  return ((data ?? []) as Row[]).filter((r) =>
    isResidentialPropertyKind(r.property_kind as string | null)
  );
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
        const inv = invRow(r.listing_investment);
        if (
          !hasTrustworthyRentBasis({
            price: card.price,
            rentEst: inv?.rent_est != null ? Number(inv.rent_est) : null,
            roiGross: inv?.roi_gross != null ? Number(inv.roi_gross) : null,
            rentConfidence: (inv?.rent_confidence as string | null) ?? null,
            comparablesCount: inv?.comparables_count ?? null,
          }) ||
          card.roi == null
        ) {
          return null;
        }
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

const ZONE_LISTING_SELECT = `
  id, title, price, sqm, city, postal_code, ccaa, source_portal, source_url,
  thumbnail_url, bedrooms, bathrooms, scraped_at, property_kind,
  opportunity_score,
  opportunity_discount_pct,
  opportunity_discount_verified,
  listing_investment ( rent_est, roi_gross, rent_confidence, comparables_count )
`;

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
  const ids = rpcRows.map((r) => r.id);
  if (!ids.length) {
    return {
      items: [],
      totalInZone: 0,
      hasMore: false,
      nextOffset: 0,
      radiusM: opts.radiusM,
    };
  }

  type ZoneRow = Row & { property_kind?: string | null; scraped_at?: string | null; price?: number };
  const rows = (await fetchListingRowsInChunks(supabase, "listings", ZONE_LISTING_SELECT, ids)) as ZoneRow[];
  const residential = rows.filter((r) => {
    if (!isResidentialPropertyKind(r.property_kind ?? null)) return false;
    if (!listingWithinFreshWindow(r.scraped_at ?? null, maxAgeDays)) return false;
    const price = Number(r.price);
    return price >= priceMin && price <= priceMax;
  });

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