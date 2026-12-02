import { isOpenAccess } from "@/lib/open-access";
import { parseScanPolygon } from "@/lib/map/parse-scan-polygon";
import {
  applyBathroomFilter,
  applyBedroomFilter,
  type ScanRunFilters,
} from "@/lib/scan/bedroom-filter";
import {
  listingMatchesScanFilters,
  normalizeScanFilters,
} from "@/lib/scan/apply-scan-filters";
import { resolveDisplayGrossRoiPct } from "@/lib/listing/gross-roi";
import { resolveRentEstMonthly } from "@/lib/listing/rent-est";
import { createAdminClient } from "@/lib/supabase/admin";
import { getDbClient, requireAppUser } from "@/lib/supabase/request-client";
import { NextResponse } from "next/server";
import { publicDbError } from "@/lib/ops/db-api-errors";

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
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

  const { data: scanRow } = await supabase.from("scans").select("polygon, filters").eq("id", id).single();
  const polygon = parseScanPolygon(scanRow?.polygon);
  const scanFilters = normalizeScanFilters(
    (scanRow?.filters ?? {}) as Record<string, unknown>
  );
  const priceMin = scanFilters.priceMin ?? 0;
  const priceMax = scanFilters.priceMax ?? 999_999_999;

  const { data, error } = await supabase
    .from("scan_results")
    .select(
      `
      rank,
      roi_gross,
      rent_est,
      rent_confidence,
      comparables_count,
      ranking_relaxed,
      listing:listings (
        id, title, price, source_url, city, postal_code, source_portal, thumbnail_url,
        bedrooms, bathrooms, sqm,
        listing_investment ( rent_est, rent_confidence, comparables_count )
      )
    `
    )
    .eq("scan_id", id)
    .order("rank");

  if (error) {
    return NextResponse.json(
      { error: publicDbError("api/scans/results", error.message) },
      { status: 500 }
    );
  }

  const rawResults = (data ?? []).map((row) => ({
    rank: row.rank,
    roi_gross: row.roi_gross,
    rent_est: row.rent_est,
    rent_confidence: row.rent_confidence,
    comparables_count: row.comparables_count,
    ranking_relaxed: row.ranking_relaxed,
    listing: Array.isArray(row.listing) ? row.listing[0] : row.listing,
  }));

  type ScanResultPayload = {
    rank: number;
    roi_gross: number;
    listing: Record<string, unknown> | null;
  };

  const rankedResults: ScanResultPayload[] = rawResults
    .filter((r) => {
      const l = r.listing as {
        price?: number;
        bedrooms?: number | null;
        bathrooms?: number | null;
        sqm?: number | null;
        source_portal?: string | null;
      } | null;
      if (!l) return false;
      return listingMatchesScanFilters(l, scanFilters);
    })
    .map((r, i) => ({
      rank: i + 1,
      roi_gross: r.roi_gross,
      rent_est: r.rent_est,
      rent_confidence: r.rent_confidence,
      comparables_count: r.comparables_count,
      ranking_relaxed: r.ranking_relaxed,
      listing: (r.listing ?? null) as Record<string, unknown> | null,
    }));

  const usedRankFilter = rawResults.length > 0 && rankedResults.length < rawResults.length;

  const mapPinsFromIds = async (pinIds: string[]) => {
    if (pinIds.length === 0) return [];
    const { data: pinRows } = await supabase.rpc("listings_pins_by_ids", { ids: pinIds });
    return (pinRows ?? []).map(
      (p: { id: string; lng: number; lat: number; price: number; roi_gross: number | null }) => ({
        id: p.id,
        lng: p.lng,
        lat: p.lat,
        price: Number(p.price),
        roi: p.roi_gross != null ? Number(p.roi_gross) : null,
      })
    );
  };

  async function listingsInZoneFiltered() {
    if (!polygon) return [];
    const geojson = JSON.stringify(polygon);
    const admin = createAdminClient();
    const { data: inPoly } = await admin.rpc("listings_in_polygon", { geojson });
    const ids = ((inPoly ?? []) as { id: string }[]).map((r) => r.id);
    if (ids.length === 0) return [];

    let q = supabase
      .from("listings")
      .select(
        `
        id, title, price, source_url, city, postal_code, source_portal, thumbnail_url,
        bedrooms, bathrooms, sqm,
        listing_investment ( rent_est, rent_confidence, roi_gross )
      `
      )
      .in("id", ids)
      .eq("status", "active")
      .eq("operation", "sale")
      .gte("price", priceMin)
      .lte("price", priceMax);
    q = applyBedroomFilter(q, scanFilters as ScanRunFilters);
    q = applyBathroomFilter(q, scanFilters as ScanRunFilters);
    const { data: rows } = await q;
    return (rows ?? []).filter((l) =>
      listingMatchesScanFilters(
        {
          price: Number(l.price),
          bedrooms: l.bedrooms as number | null,
          bathrooms: l.bathrooms as number | null,
          sqm: l.sqm as number | null,
          source_portal: l.source_portal as string | null,
        },
        scanFilters
      )
    );
  }

  async function listingsInZoneRelaxed() {
    if (!polygon) return [];
    const geojson = JSON.stringify(polygon);
    const admin = createAdminClient();
    const { data: inPoly } = await admin.rpc("listings_in_polygon", { geojson });
    const ids = ((inPoly ?? []) as { id: string }[]).map((r) => r.id);
    if (ids.length === 0) return [];

    let q = supabase
      .from("listings")
      .select(
        `
        id, title, price, source_url, city, postal_code, source_portal, thumbnail_url,
        bedrooms, bathrooms, sqm,
        listing_investment ( rent_est, rent_confidence, roi_gross )
      `
      )
      .in("id", ids)
      .eq("status", "active")
      .eq("operation", "sale")
      .gte("price", priceMin)
      .lte("price", priceMax);
    if (scanFilters.sourcePortals?.length) {
      q = q.in("source_portal", scanFilters.sourcePortals);
    }
    const { data: rows } = await q;
    return rows ?? [];
  }

  let displayResults = rankedResults;
  let usedMapFallback = false;
  let usedRelaxedZoneFallback = false;

  if (displayResults.length === 0) {
    let zoneRows = await listingsInZoneFiltered();
    if (zoneRows.length === 0) {
      zoneRows = await listingsInZoneRelaxed();
      usedRelaxedZoneFallback = zoneRows.length > 0;
    }
    if (zoneRows.length > 0) {
      usedMapFallback = rawResults.length === 0;
      const mapped = zoneRows
        .map((l) => {
          const inv = Array.isArray(l.listing_investment)
            ? l.listing_investment[0]
            : l.listing_investment;
          const price = Number(l.price);
          const rent = resolveRentEstMonthly(price, inv?.rent_est != null ? Number(inv.rent_est) : null);
          const roi =
            resolveDisplayGrossRoiPct(price, rent, inv?.roi_gross != null ? Number(inv.roi_gross) : null, {
              rent_confidence: (inv?.rent_confidence as string | null) ?? null,
              comparables_count: (inv as { comparables_count?: number | null })?.comparables_count ?? null,
            }) ?? 0;
          return {
            rank: 0,
            roi_gross: Number(roi),
            listing: {
              id: l.id,
              title: l.title,
              price: l.price,
              source_url: l.source_url,
              city: l.city,
              source_portal: l.source_portal,
              thumbnail_url: l.thumbnail_url,
              bedrooms: l.bedrooms,
              bathrooms: l.bathrooms,
              sqm: l.sqm,
              listing_investment: inv
                ? {
                    rent_est: inv.rent_est != null ? Number(inv.rent_est) : null,
                    rent_confidence: inv.rent_confidence as string | null,
                  }
                : undefined,
            },
          };
        })
        .sort((a, b) => b.roi_gross - a.roi_gross);

      displayResults = mapped.map((r, i) => ({
        rank: i + 1,
        roi_gross: r.roi_gross,
        listing: r.listing as Record<string, unknown>,
      }));
    }
  }

  let zoneTotal = 0;
  let zoneMatchingFilters = 0;
  if (polygon) {
    const geojson = JSON.stringify(polygon);
    const admin = createAdminClient();
    const { data: inPoly } = await admin.rpc("listings_in_polygon", { geojson });
    const zoneIds = ((inPoly ?? []) as { id: string }[]).map((r) => r.id);
    zoneTotal = zoneIds.length;
    if (zoneIds.length > 0) {
      let zq = supabase
        .from("listings")
        .select("id, price, bedrooms, bathrooms, sqm, source_portal")
        .in("id", zoneIds)
        .eq("status", "active")
        .eq("operation", "sale")
        .gte("price", priceMin)
        .lte("price", priceMax);
      zq = applyBedroomFilter(zq, scanFilters as ScanRunFilters);
      zq = applyBathroomFilter(zq, scanFilters as ScanRunFilters);
      const { data: zoneRows } = await zq;
      zoneMatchingFilters = (zoneRows ?? []).filter((l) =>
        listingMatchesScanFilters(
          {
            price: Number(l.price),
            bedrooms: l.bedrooms as number | null,
            bathrooms: l.bathrooms as number | null,
            sqm: l.sqm as number | null,
            source_portal: l.source_portal as string | null,
          },
          scanFilters
        )
      ).length;
    }
  }

  const pinIds = displayResults.map((r) => r.listing?.id).filter(Boolean) as string[];
  let pins = await mapPinsFromIds(pinIds);

  if (pins.length === 0 && polygon?.coordinates?.[0]?.length) {
    const ring = polygon.coordinates[0];
    const lngs = ring.map((c) => c[0]!);
    const lats = ring.map((c) => c[1]!);
    const { data: mapRows } = await supabase.rpc("map_listings_in_bbox", {
      min_lng: Math.min(...lngs),
      min_lat: Math.min(...lats),
      max_lng: Math.max(...lngs),
      max_lat: Math.max(...lats),
      max_rows: 800,
    });
    pins = (mapRows ?? [])
      .map(
        (p: { id: string; lng: number; lat: number; price: number; roi_gross: number | null }) => ({
          id: p.id,
          lng: p.lng,
          lat: p.lat,
          price: Number(p.price),
          roi: p.roi_gross != null ? Number(p.roi_gross) : null,
        })
      )
      .filter((p: { price: number }) => p.price >= priceMin && p.price <= priceMax);
  }

  return NextResponse.json({
    results: displayResults,
    pins,
    mapCount: pins.length,
    resultTotal: displayResults.length,
    zoneTotal,
    zoneMatchingFilters,
    polygon,
    filters: scanFilters,
    usedMapFallback,
    usedRelaxedZoneFallback,
    usedRankFilter,
  });
}
