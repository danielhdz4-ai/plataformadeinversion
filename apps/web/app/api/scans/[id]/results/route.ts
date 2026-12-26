import { isOpenAccess } from "@/lib/open-access";
import { parseScanPolygon } from "@/lib/map/parse-scan-polygon";
import type { ScanRunFilters } from "@/lib/scan/bedroom-filter";
import {
  listingMatchesScanFilters,
  normalizeScanFilters,
} from "@/lib/scan/apply-scan-filters";
import { createAdminClient } from "@/lib/supabase/admin";
import { getDbClient, requireAppUser } from "@/lib/supabase/request-client";
import { NextRequest, NextResponse } from "next/server";
import { publicDbError } from "@/lib/ops/db-api-errors";
import { listingFirmKey } from "@/lib/listing/listing-firm-key";
import { passesMapPinQualityGate } from "@/lib/map/map-pin-quality";
import { fetchListingRowsInChunks } from "@/lib/supabase/fetch-in-chunks";

const DEFAULT_LIMIT = 80;
const MAX_LIMIT = 200;
const MAP_PIN_CHUNK = 400;
const SCAN_RESULT_CACHE_MS = 45_000;
const SCAN_RESULT_CACHE_MAX = 64;

type ScanResultsBody = Record<string, unknown>;
const scanResultCache = new Map<string, { at: number; body: ScanResultsBody }>();

function scanCacheGet(key: string): ScanResultsBody | null {
  const row = scanResultCache.get(key);
  if (!row || Date.now() - row.at > SCAN_RESULT_CACHE_MS) return null;
  return row.body;
}

function scanCacheSet(key: string, body: ScanResultsBody) {
  if (scanResultCache.size >= SCAN_RESULT_CACHE_MAX) {
    const oldest = scanResultCache.keys().next().value;
    if (oldest) scanResultCache.delete(oldest);
  }
  scanResultCache.set(key, { at: Date.now(), body });
}

export async function GET(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const supabase = await getDbClient();
  if (!isOpenAccess()) {
    const auth = await requireAppUser();
    if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });
    const { data: scan } = await supabase.from("scans").select("user_id").eq("id", id).single();
    if (!scan || scan.user_id !== auth.user.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
  }

  const view = req.nextUrl.searchParams.get("view");
  const forMapOnly = view === "map";
  const forListOnly = view === "list";
  const forBundle = view == null || view === "";
  const includeQualityExcluded =
    req.nextUrl.searchParams.get("includeQualityExcluded") === "1";
  const limitParam = Number(
    req.nextUrl.searchParams.get("limit") ?? (forMapOnly ? MAX_LIMIT : DEFAULT_LIMIT)
  );
  const offsetParam = Number(req.nextUrl.searchParams.get("offset") ?? 0);
  const limit = Math.min(MAX_LIMIT, Math.max(1, Number.isFinite(limitParam) ? limitParam : DEFAULT_LIMIT));
  const offset = Math.max(0, Number.isFinite(offsetParam) ? offsetParam : 0);

  const cacheKey = `${id}:${view ?? "bundle"}:${includeQualityExcluded ? 1 : 0}:${limit}:${offset}`;

  const { data: scanRow } = await supabase
    .from("scans")
    .select(
      "polygon, filters, status, zone_total, zone_matching_filters, result_total, completion_reason"
    )
    .eq("id", id)
    .single();

  const scanCompleted = scanRow?.status === "completed";
  if (scanCompleted) {
    const cached = scanCacheGet(cacheKey);
    if (cached) {
      const hit = NextResponse.json(cached);
      hit.headers.set("Cache-Control", "private, s-maxage=30, stale-while-revalidate=90");
      return hit;
    }
  }

  const polygon = parseScanPolygon(scanRow?.polygon);
  const rawScanFilters = (scanRow?.filters ?? {}) as Record<string, unknown>;
  const scanFilters = normalizeScanFilters(rawScanFilters);
  const qualityExcludedCount =
    typeof rawScanFilters.qualityExcludedCount === "number"
      ? rawScanFilters.qualityExcludedCount
      : 0;
  const qualityExcludedIds = Array.isArray(rawScanFilters.qualityExcludedIds)
    ? rawScanFilters.qualityExcludedIds.filter((x): x is string => typeof x === "string")
    : [];

  const { count: resultsCount, error: countErr } = await supabase
    .from("scan_results")
    .select("listing_id", { count: "exact", head: true })
    .eq("scan_id", id);
  if (countErr) {
    return NextResponse.json(
      { error: publicDbError("api/scans/results count", countErr.message) },
      { status: 500 }
    );
  }

  const resultTotal = scanRow?.result_total ?? resultsCount ?? 0;
  const zoneTotalKnown = scanRow?.zone_total != null;
  const zoneTotal = scanRow?.zone_total ?? 0;
  const zoneMatchingFilters = scanRow?.zone_matching_filters ?? 0;

  const admin = createAdminClient();

  if (resultTotal === 0 && !(includeQualityExcluded && qualityExcludedIds.length > 0)) {
    return NextResponse.json({
      results: [],
      pins: [],
      mapCount: 0,
      resultTotal: 0,
      zoneTotal,
      zoneTotalKnown,
      zoneMatchingFilters,
      polygon,
      filters: scanFilters,
      usedMapFallback: false,
      usedRelaxedZoneFallback: false,
      usedRankFilter: false,
      status: scanRow?.status,
      completionReason: scanRow?.completion_reason,
      qualityExcludedCount,
      limit,
      offset,
    });
  }

  const rankFullRange = forMapOnly || forBundle;
  const rangeFrom = rankFullRange ? 0 : offset;
  const rangeTo = rankFullRange
    ? Math.max(0, resultTotal - 1)
    : Math.min(offset + limit - 1, Math.max(offset, resultTotal - 1));

  let ranked: {
    rank: number;
    roi_gross: number | null;
    listing_id: string;
    rent_est: number | null;
    rent_confidence: string | null;
    comparables_count: number | null;
    ranking_relaxed: boolean | null;
  }[] = [];

  if (resultTotal > 0) {
    const { data: rankRows, error } = await supabase
      .from("scan_results")
      .select(
        "rank, roi_gross, listing_id, rent_est, rent_confidence, comparables_count, ranking_relaxed"
      )
      .eq("scan_id", id)
      .order("rank")
      .range(rangeFrom, Math.max(rangeFrom, rangeTo));

    if (error) {
      return NextResponse.json(
        { error: publicDbError("api/scans/results", error.message) },
        { status: 500 }
      );
    }
    ranked = (rankRows ?? []) as typeof ranked;
  }

  const listingIds = ranked.map((r) => r.listing_id as string);

  type ListingPayload = Record<string, unknown>;
  let listingsById = new Map<string, ListingPayload>();

  if (listingIds.length > 0) {
    const rows = await fetchListingRowsInChunks<{
      id: string;
      title: string | null;
      price: number;
      source_url: string | null;
      city: string | null;
      postal_code: string | null;
      source_portal: string | null;
      thumbnail_url: string | null;
      bedrooms: number | null;
      bathrooms: number | null;
      sqm: number | null;
      status: string | null;
    }>(
      admin,
      "listings",
      `id, title, price, source_url, city, postal_code, source_portal, thumbnail_url,
       bedrooms, bathrooms, sqm, status,
       listing_investment ( rent_est, rent_confidence, comparables_count )`,
      listingIds
    );
    listingsById = new Map(rows.map((l) => [l.id, l as unknown as ListingPayload]));
  }

  const mapRankedToDisplay = (opts: { skipScanFilters: boolean; skipQualityGate: boolean }) =>
    ranked
      .map((row) => {
        const listing = listingsById.get(row.listing_id as string);
        if (!listing) return null;
        const l = listing as {
          price?: number;
          bedrooms?: number | null;
          bathrooms?: number | null;
          sqm?: number | null;
          source_portal?: string | null;
          status?: string | null;
          listing_investment?:
            | { rent_est?: number | null; rent_confidence?: string | null; comparables_count?: number | null }
            | { rent_est?: number | null; rent_confidence?: string | null; comparables_count?: number | null }[]
            | null;
        };
        if (l.status && l.status !== "active") return null;
        const inv = Array.isArray(l.listing_investment) ? l.listing_investment[0] : l.listing_investment;
        const roi = row.roi_gross != null ? Number(row.roi_gross) : null;
        const rentEst =
          inv?.rent_est != null ? Number(inv.rent_est) : row.rent_est != null ? Number(row.rent_est) : null;
        if (
          !opts.skipQualityGate &&
          !passesMapPinQualityGate({
            roi,
            rentEst,
            rentConfidence: inv?.rent_confidence ?? row.rent_confidence,
            comparablesCount: inv?.comparables_count ?? row.comparables_count,
          })
        ) {
          return null;
        }
        if (
          !opts.skipScanFilters &&
          !forMapOnly &&
          !listingMatchesScanFilters(
            {
              price: Number(l.price),
              bedrooms: l.bedrooms ?? null,
              bathrooms: l.bathrooms ?? null,
              sqm: l.sqm ?? null,
              source_portal: l.source_portal ?? null,
            },
            scanFilters
          )
        ) {
          return null;
        }
        return {
          rank: row.rank,
          roi_gross: row.roi_gross,
          rent_est: row.rent_est,
          rent_confidence: row.rent_confidence,
          comparables_count: row.comparables_count,
          ranking_relaxed: row.ranking_relaxed,
          listing,
        };
      })
      .filter(Boolean);

  let displayResults = mapRankedToDisplay({ skipScanFilters: false, skipQualityGate: false });
  let usedPersistedResultsFallback = false;
  if (
    !forMapOnly &&
    scanCompleted &&
    resultTotal > 0 &&
    ranked.length > 0 &&
    displayResults.length === 0
  ) {
    displayResults = mapRankedToDisplay({ skipScanFilters: true, skipQualityGate: false });
    usedPersistedResultsFallback = displayResults.length > 0;
  }
  if (
    !forMapOnly &&
    scanCompleted &&
    resultTotal > 0 &&
    ranked.length > 0 &&
    displayResults.length === 0
  ) {
    displayResults = mapRankedToDisplay({ skipScanFilters: true, skipQualityGate: true });
    usedPersistedResultsFallback = displayResults.length > 0;
  }

  type ResultItem = {
    rank: number | null;
    roi_gross: number | null;
    rent_est: number | null;
    rent_confidence: string | null;
    comparables_count: number | null;
    ranking_relaxed: boolean | null;
    qualityExcluded?: boolean;
    listing: ListingPayload;
  };
  let extraExcluded: ResultItem[] = [];
  if (includeQualityExcluded && qualityExcludedIds.length > 0) {
    const rankedSet = new Set(listingIds);
    const toLoad = qualityExcludedIds.filter((eid) => !rankedSet.has(eid));
    if (toLoad.length > 0) {
      const extraRows = await fetchListingRowsInChunks<{
        id: string;
        title: string | null;
        price: number;
        source_url: string | null;
        city: string | null;
        postal_code: string | null;
        source_portal: string | null;
        thumbnail_url: string | null;
        bedrooms: number | null;
        bathrooms: number | null;
        sqm: number | null;
      }>(
        admin,
        "listings",
        `id, title, price, source_url, city, postal_code, source_portal, thumbnail_url,
         bedrooms, bathrooms, sqm,
         listing_investment ( rent_est, rent_confidence )`,
        toLoad
      );
      extraExcluded = extraRows.map((listing) => ({
        rank: null,
        roi_gross: null,
        rent_est: null,
        rent_confidence: null,
        comparables_count: null,
        ranking_relaxed: false,
        qualityExcluded: true,
        listing: listing as unknown as ListingPayload,
      }));
    }
  }
  const rankedOnly = displayResults as ResultItem[];
  const firmBest = new Map<string, ResultItem>();
  for (const row of rankedOnly) {
    const l = row.listing as {
      city?: string | null;
      price?: number;
      sqm?: number | null;
      bedrooms?: number | null;
    };
    const key = listingFirmKey({
      city: l.city,
      price: Number(l.price),
      sqm: l.sqm,
      bedrooms: l.bedrooms,
    });
    const prev = firmBest.get(key);
    if (!prev || (row.rank ?? 9999) < (prev.rank ?? 9999)) firmBest.set(key, row);
  }
  const combinedResults: ResultItem[] = [...firmBest.values(), ...extraExcluded];

  const validListingIds = combinedResults
    .map((r) => (r.listing as { id?: string }).id)
    .filter((pid): pid is string => Boolean(pid));
  const pinIdList =
    includeQualityExcluded
      ? [...validListingIds, ...qualityExcludedIds.filter((eid) => !validListingIds.includes(eid))]
      : validListingIds;

  let pagedResults = combinedResults;
  if (forBundle && !forMapOnly) {
    pagedResults = combinedResults.slice(offset, offset + limit);
  }

  if (forMapOnly && pinIdList.length > MAP_PIN_CHUNK) {
    const pinIdSlices: string[][] = [];
    for (let i = 0; i < pinIdList.length; i += MAP_PIN_CHUNK) {
      pinIdSlices.push(pinIdList.slice(i, i + MAP_PIN_CHUNK));
    }
    const pins: {
      id: string;
      lng: number;
      lat: number;
      price: number;
      roi: number | null;
    }[] = [];
    for (const slice of pinIdSlices) {
      const { data: pinRows } = await admin.rpc("listings_pins_by_ids", { ids: slice });
      for (const p of pinRows ?? []) {
        pins.push({
          id: p.id as string,
          lng: p.lng as number,
          lat: p.lat as number,
          price: Number(p.price),
          roi: p.roi_gross != null ? Number(p.roi_gross) : null,
        });
      }
    }
    const body: ScanResultsBody = {
      results: [],
      pins,
      mapCount: pins.length,
      usedMapFallback: false,
      usedRelaxedZoneFallback: usedPersistedResultsFallback,
      usedRankFilter: false,
      resultTotal,
      zoneTotal,
      zoneTotalKnown,
      zoneMatchingFilters,
      shownCount: pins.length,
      polygon,
      filters: scanFilters,
      status: scanRow?.status,
      completionReason: scanRow?.completion_reason,
      qualityExcludedCount,
      limit,
      offset: 0,
    };
    if (scanCompleted) scanCacheSet(cacheKey, body);
    const hit = NextResponse.json(body);
    hit.headers.set("Cache-Control", "private, s-maxage=30, stale-while-revalidate=90");
    return hit;
  }

  const pinIds = pinIdList;
  let pins: { id: string; lng: number; lat: number; price: number; roi: number | null }[] = [];
  if (pinIds.length > 0) {
    const { data: pinRows } = await admin.rpc("listings_pins_by_ids", { ids: pinIds });
    const allowedPinIds = new Set(
      combinedResults
        .map((r) => (r.listing as { id?: string }).id)
        .filter((pid): pid is string => Boolean(pid))
    );
    pins = (pinRows ?? []).map(
      (p: { id: string; lng: number; lat: number; price: number; roi_gross: number | null }) => ({
        id: p.id,
        lng: p.lng,
        lat: p.lat,
        price: Number(p.price),
        roi: p.roi_gross != null ? Number(p.roi_gross) : null,
      })
    );
    if (allowedPinIds.size > 0) {
      pins = pins.filter((p) => allowedPinIds.has(p.id));
    }
  }

  if (!forMapOnly && !forBundle && pins.length !== combinedResults.length) {
    const allowed = new Set(
      combinedResults
        .map((r) => (r?.listing as { id?: string } | undefined)?.id)
        .filter((id): id is string => Boolean(id))
    );
    pins = pins.filter((p) => allowed.has(p.id));
  }

  const body: ScanResultsBody = {
    results: forMapOnly ? [] : forListOnly ? combinedResults : pagedResults,
    pins: forListOnly ? [] : pins,
    mapCount: pins.length,
    resultTotal,
    zoneTotal,
    zoneTotalKnown,
    zoneMatchingFilters,
    shownCount: forMapOnly ? pins.length : pagedResults.length,
    polygon,
    filters: scanFilters,
    usedMapFallback: false,
    usedRelaxedZoneFallback: usedPersistedResultsFallback,
    usedRankFilter: false,
    status: scanRow?.status,
    completionReason: scanRow?.completion_reason,
    qualityExcludedCount,
    limit,
    offset: forMapOnly || forBundle ? 0 : offset,
  };
  if (scanCompleted) scanCacheSet(cacheKey, body);
  const res = NextResponse.json(body);
  res.headers.set("Cache-Control", "private, s-maxage=30, stale-while-revalidate=90");
  return res;
}