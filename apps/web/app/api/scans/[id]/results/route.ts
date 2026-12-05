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
import { fetchAllScanResultListingIds } from "@/lib/scan/fetch-scan-result-ids.server";
import { fetchListingRowsInChunks } from "@/lib/supabase/fetch-in-chunks";

const DEFAULT_LIMIT = 80;
const MAX_LIMIT = 200;
const MAP_PIN_CHUNK = 400;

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
  const forMap = view === "map";
  const includeQualityExcluded =
    req.nextUrl.searchParams.get("includeQualityExcluded") === "1";
  const limitParam = Number(req.nextUrl.searchParams.get("limit") ?? (forMap ? MAX_LIMIT : DEFAULT_LIMIT));
  const offsetParam = Number(req.nextUrl.searchParams.get("offset") ?? 0);
  const limit = Math.min(MAX_LIMIT, Math.max(1, Number.isFinite(limitParam) ? limitParam : DEFAULT_LIMIT));
  const offset = Math.max(0, Number.isFinite(offsetParam) ? offsetParam : 0);

  const { data: scanRow } = await supabase
    .from("scans")
    .select(
      "polygon, filters, status, zone_total, zone_matching_filters, result_total, completion_reason"
    )
    .eq("id", id)
    .single();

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

  const rangeFrom = forMap ? 0 : offset;
  const rangeTo = forMap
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
    }>(
      admin,
      "listings",
      `id, title, price, source_url, city, postal_code, source_portal, thumbnail_url,
       bedrooms, bathrooms, sqm,
       listing_investment ( rent_est, rent_confidence )`,
      listingIds
    );
    listingsById = new Map(rows.map((l) => [l.id, l as unknown as ListingPayload]));
  }

  const displayResults = ranked
    .map((row) => {
      const listing = listingsById.get(row.listing_id as string);
      if (!listing) return null;
      const l = listing as {
        price?: number;
        bedrooms?: number | null;
        bathrooms?: number | null;
        sqm?: number | null;
        source_portal?: string | null;
      };
      if (
        !forMap &&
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
  const combinedResults: ResultItem[] = [
    ...(displayResults as ResultItem[]),
    ...extraExcluded,
  ];

  const allResultIds: string[] = [];
  if (forMap && resultTotal > ranked.length) {
    try {
      allResultIds.push(...(await fetchAllScanResultListingIds(supabase, id)));
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      return NextResponse.json(
        { error: publicDbError("api/scans/results map ids", msg) },
        { status: 500 }
      );
    }
  } else {
    for (const r of ranked) allResultIds.push(r.listing_id as string);
  }
  if (includeQualityExcluded && qualityExcludedIds.length > 0) {
    for (const eid of qualityExcludedIds) {
      if (!allResultIds.includes(eid)) allResultIds.push(eid);
    }
  }

  if (forMap && allResultIds.length > MAP_PIN_CHUNK) {
    const pinIdSlices: string[][] = [];
    for (let i = 0; i < allResultIds.length; i += MAP_PIN_CHUNK) {
      pinIdSlices.push(allResultIds.slice(i, i + MAP_PIN_CHUNK));
    }
    const pins: {
      id: string;
      lng: number;
      lat: number;
      price: number;
      roi: number | null;
    }[] = [];
    for (const slice of pinIdSlices) {
      const { data: pinRows } = await supabase.rpc("listings_pins_by_ids", { ids: slice });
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
    return NextResponse.json({
      results: [],
      pins,
      mapCount: pins.length,
      usedMapFallback: false,
      usedRelaxedZoneFallback: false,
      usedRankFilter: false,
      resultTotal,
      zoneTotal,
      zoneMatchingFilters,
      polygon,
      filters: scanFilters,
      status: scanRow?.status,
      completionReason: scanRow?.completion_reason,
      qualityExcludedCount,
      limit,
      offset: 0,
    });
  }

  const pinIds = forMap
    ? allResultIds
    : includeQualityExcluded
      ? [...listingIds, ...qualityExcludedIds.filter((eid) => !listingIds.includes(eid))]
      : listingIds;
  let pins: { id: string; lng: number; lat: number; price: number; roi: number | null }[] = [];
  if (pinIds.length > 0) {
    const { data: pinRows } = await supabase.rpc("listings_pins_by_ids", { ids: pinIds });
    pins = (pinRows ?? []).map(
      (p: { id: string; lng: number; lat: number; price: number; roi_gross: number | null }) => ({
        id: p.id,
        lng: p.lng,
        lat: p.lat,
        price: Number(p.price),
        roi: p.roi_gross != null ? Number(p.roi_gross) : null,
      })
    );
  }

  if (!forMap && pins.length !== combinedResults.length) {
    const allowed = new Set(
      combinedResults
        .map((r) => (r?.listing as { id?: string } | undefined)?.id)
        .filter((id): id is string => Boolean(id))
    );
    pins = pins.filter((p) => allowed.has(p.id));
  }

  return NextResponse.json({
    results: combinedResults,
    pins,
    mapCount: forMap ? pins.length : pins.length,
    resultTotal,
    zoneTotal,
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