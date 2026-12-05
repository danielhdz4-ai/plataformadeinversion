import { isResidentialPropertyKind } from "@/lib/listing/residential-kind";
import { scanOperationUsesRoi } from "@/lib/investment/operations";
import { type ScanRunFilters } from "@/lib/scan/bedroom-filter";
import { listingMatchesScanFilters, normalizeScanFilters } from "@/lib/scan/apply-scan-filters";
import { notifyScanCompleteIfRequested } from "@/lib/email/scan-complete";
import { fetchAllPolygonListingIds } from "@/lib/scan/polygon-listing-ids.server";
import { EMPTY_ZONE_NOTICE, lowStockNotice } from "@/lib/scan/user-facing-messages";
import { createAdminClient } from "@/lib/supabase/admin";
import { parseScanPolygon } from "@/lib/map/parse-scan-polygon";
import type { ScanPolygon } from "@/lib/scan/types";
import {
  loadRoomRentComparablesForScan,
  scanRankRoiForListing,
} from "@/lib/scan/resolve-scan-roi";
import { validateScanPolygon } from "@/lib/scan/validate-scan-polygon";
import {
  fetchListingRowsInChunks,
  fetchRowsInChunksByColumn,
} from "@/lib/supabase/fetch-in-chunks";
import { loadListingPinsByIds } from "@/lib/scan/load-listing-pins.server";
import { runScanStep } from "@/lib/scan/scan-step-budget";
import { loadCpCentroidsByPostalCode } from "@/lib/scan/load-cp-centroids.server";
import {
  dedupeScanListingsByPriceRent,
  isEligibleForScanRanking,
  scanGeoContextFromFilters,
} from "@/lib/scan/scan-listing-quality";
import { fetchSerpaviForListings } from "@/lib/listing/serpavi-query";
import { isSqmPlausible } from "@pi/engine";
import { SCAN_ZONE_SOFT_WARN_BELOW } from "@/lib/scan/zone-target";

type ListingRow = {
  id: string;
  price: number;
  bedrooms: number | null;
  bathrooms: number | null;
  sqm: number | null;
  property_kind: string | null;
  source_portal: string | null;
  postal_code: string | null;
  city: string | null;
  geocode_quality: number | null;
  title: string | null;
  opportunity_discount_pct: number | null;
  opportunity_score: number | null;
};

type InvMapRow = {
  rent_est: number | null;
  roi_gross: number | null;
  rent_confidence: string | null;
  comparables_count: number | null;
};

type InvRow = InvMapRow & { listing_id: string };

async function finalizeScan(
  admin: ReturnType<typeof createAdminClient>,
  scanId: string,
  opts: {
    status: "completed" | "completed_empty" | "failed";
    resultTotal: number;
    zoneTotal: number;
    zoneMatchingFilters: number;
    completionReason: string | null;
    qualityMeta?: { excludedCount: number; excludedIds: string[] };
  }
) {
  const patch: Record<string, unknown> = {
    status: opts.status,
    progress_pct: 100,
    error_message: null,
    completion_reason: opts.completionReason,
    result_total: opts.resultTotal,
    zone_total: opts.zoneTotal,
    zone_matching_filters: opts.zoneMatchingFilters,
  };
  if (opts.qualityMeta && (opts.qualityMeta.excludedCount > 0 || opts.qualityMeta.excludedIds.length > 0)) {
    const { data: scanMeta } = await admin.from("scans").select("filters").eq("id", scanId).maybeSingle();
    const prev = (scanMeta?.filters ?? {}) as Record<string, unknown>;
    patch.filters = {
      ...prev,
      qualityExcludedCount: opts.qualityMeta.excludedCount,
      qualityExcludedIds: opts.qualityMeta.excludedIds,
    };
  }
  await admin.from("scans").update(patch).eq("id", scanId);
  if (opts.status === "completed" && opts.resultTotal > 0) {
    await notifyScanCompleteIfRequested(scanId);
  }
}

function listingFilterCtx(l: ListingRow) {
  return {
    price: Number(l.price),
    bedrooms: l.bedrooms,
    bathrooms: l.bathrooms,
    sqm: l.sqm,
    source_portal: l.source_portal,
  };
}

export async function runScanForPolygon(
  scanId: string,
  polygon: ScanPolygon,
  filters: ScanRunFilters,
  operation: string = "buy_to_rent"
) {
  const admin = createAdminClient();
  await admin.from("scans").update({ status: "running", progress_pct: 10 }).eq("id", scanId);

  const norm = normalizeScanFilters(filters as Record<string, unknown>);
  const priceMin = norm.priceMin ?? 0;
  const priceMax = norm.priceMax ?? 999_999_999;
  if (!Number.isFinite(priceMin) || !Number.isFinite(priceMax)) {
    throw new Error("Filtros de precio inválidos");
  }

  const poly = parseScanPolygon(polygon) ?? polygon;
  const polyValid = validateScanPolygon(poly);
  if (!polyValid.ok) {
    await finalizeScan(admin, scanId, {
      status: "failed",
      resultTotal: 0,
      zoneTotal: 0,
      zoneMatchingFilters: 0,
      completionReason: polyValid.message,
    });
    return 0;
  }

  const geojson = JSON.stringify(poly);

  const zoneStep = await runScanStep(scanId, "zone_ids", 50_000, () =>
    fetchAllPolygonListingIds(admin, geojson)
  );
  if (!zoneStep.ok || zoneStep.value == null) {
    throw new Error(`zone_inventory: ${zoneStep.error}`);
  }
  const ids = zoneStep.value;
  const zoneTotal = ids.length;

  if (ids.length === 0) {
    await finalizeScan(admin, scanId, {
      status: "completed_empty",
      resultTotal: 0,
      zoneTotal: 0,
      zoneMatchingFilters: 0,
      completionReason: EMPTY_ZONE_NOTICE,
    });
    return 0;
  }

  const LISTING_COLS =
    "id, price, bedrooms, bathrooms, sqm, property_kind, source_portal, postal_code, city, geocode_quality, title, opportunity_discount_pct, opportunity_score";

  const allRows = await fetchListingRowsInChunks<ListingRow>(
    admin,
    "listings",
    LISTING_COLS,
    ids
  );

  const residential = allRows.filter((l) => isResidentialPropertyKind(l.property_kind));
  const listingIds = residential.map((l) => l.id);
  const geoCtx = scanGeoContextFromFilters(filters as Record<string, unknown>);
  const cpCentroidByCode = await loadCpCentroidsByPostalCode(
    admin,
    residential.map((l) => l.postal_code ?? "")
  );
  const pinStep = await runScanStep(scanId, "listing_pins", 8_000, () =>
    loadListingPinsByIds(admin, listingIds)
  );
  const pinById = pinStep.ok && pinStep.value ? pinStep.value : new Map();
  const qualityDegraded = pinStep.degraded;

  const QUALITY_EXCLUDED_ID_CAP = 80;
  let excludedQuality = 0;
  const qualityExcludedIds: string[] = [];
  const qualityResidential = residential.filter((l) => {
    const pin = pinById.get(l.id);
    const cpKey = l.postal_code?.replace(/\D/g, "").slice(0, 5);
    const gate = isEligibleForScanRanking(
      {
        id: l.id,
        price: Number(l.price),
        sqm: l.sqm,
        city: l.city,
        postal_code: l.postal_code,
        geocode_quality: l.geocode_quality,
        title: l.title,
      },
      pin,
      geoCtx,
      {
        skipDistanceCheck: qualityDegraded,
        cpCentroid: cpKey ? cpCentroidByCode.get(cpKey) : undefined,
      }
    );
    if (!gate.ok) {
      excludedQuality += 1;
      if (qualityExcludedIds.length < QUALITY_EXCLUDED_ID_CAP) {
        qualityExcludedIds.push(l.id);
      }
      return false;
    }
    return true;
  });

  const zoneMatchingFilters = qualityResidential.filter((l) =>
    listingMatchesScanFilters(listingFilterCtx(l), norm)
  ).length;
  const investments = await fetchRowsInChunksByColumn<InvRow>(
    admin,
    "listing_investment",
    "listing_id, rent_est, roi_gross, rent_confidence, comparables_count",
    "listing_id",
    listingIds
  );

  const invMap = new Map<string, InvMapRow>(
    investments.map((i) => [
      i.listing_id,
      {
        rent_est: i.rent_est,
        roi_gross: i.roi_gross,
        rent_confidence: i.rent_confidence,
        comparables_count: i.comparables_count,
      },
    ])
  );

  const useRoi = scanOperationUsesRoi(operation);
  const minRoi = norm.minRoiGross ?? 0;

  const roomCompsById =
    operation === "buy_to_rent_rooms" && listingIds.length > 0
      ? await loadRoomRentComparablesForScan(admin, listingIds)
      : new Map<string, import("@/lib/listing/summary-types").RentComparable[]>();

  const serpaviById = useRoi
    ? await fetchSerpaviForListings(
        admin,
        qualityResidential.map((l) => ({
          id: l.id,
          city: l.city,
          postal_code: l.postal_code,
        }))
      )
    : new Map();

  const passesWizard = (l: ListingRow) =>
    listingMatchesScanFilters(listingFilterCtx(l), norm);

  const filteredListings = dedupeScanListingsByPriceRent(
    qualityResidential.filter((l) => {
      if (!passesWizard(l)) return false;
      if (!isSqmPlausible(l.sqm)) return false;
      if (!useRoi) return true;
      const inv = invMap.get(l.id);
      const price = Number(l.price);
      const { roiGross: roi } = scanRankRoiForListing(
        operation,
        price,
        l.bedrooms,
        inv,
        roomCompsById.get(l.id)
      );
      if (norm.onlyWithRoi && (roi == null || roi <= 0)) return false;
      if (minRoi > 0 && (roi == null || roi < minRoi)) return false;
      return true;
    }),
    new Map(
      [...invMap.entries()].map(([id, inv]) => [
        id,
        inv.rent_est != null ? Number(inv.rent_est) : null,
      ])
    )
  );

  const mapRanked = (rows: ListingRow[], opts?: { useRawRoi?: boolean }) => {
    const relaxed = Boolean(opts?.useRawRoi);
    return rows
      .map((l) => {
        const price = Number(l.price);
        const inv = invMap.get(l.id);
        const discount =
          l.opportunity_discount_pct != null ? Number(l.opportunity_discount_pct) : null;
        const score = l.opportunity_score != null ? Number(l.opportunity_score) : null;
        if (!useRoi) {
          const rentEst = inv?.rent_est != null ? Number(inv.rent_est) : null;
          const compN = inv?.comparables_count != null ? Number(inv.comparables_count) : null;
          return {
            listing_id: l.id,
            roi_gross: null as number | null,
            price,
            discount_pct: discount,
            opportunity_score: score,
            rent_est: rentEst,
            rent_confidence: inv?.rent_confidence ?? null,
            rent_basis: null as string | null,
            comparables_count: compN,
            ranking_relaxed: relaxed,
          };
        }
        const ranked = scanRankRoiForListing(
          operation,
          price,
          l.bedrooms,
          inv,
          roomCompsById.get(l.id),
          {
            preferStoredRoi: opts?.useRawRoi,
            serpavi: serpaviById.get(l.id) ?? null,
            sqm: l.sqm,
          }
        );
        return {
          listing_id: l.id,
          roi_gross: ranked.roiGross,
          price,
          discount_pct: discount,
          opportunity_score: score,
          rent_est: ranked.rentMonthly,
          rent_confidence: ranked.rentConfidence,
          rent_basis: ranked.rentBasis,
          comparables_count: ranked.comparablesCount,
          ranking_relaxed: relaxed,
        };
      })
      .sort((a, b) => {
        if (!useRoi) {
          const dA = a.discount_pct ?? -Infinity;
          const dB = b.discount_pct ?? -Infinity;
          if (dB !== dA) return dB - dA;
          const sA = a.opportunity_score ?? -Infinity;
          const sB = b.opportunity_score ?? -Infinity;
          if (sB !== sA) return sB - sA;
          return (b.price ?? 0) - (a.price ?? 0);
        }
        return (b.roi_gross ?? -1) - (a.roi_gross ?? -1);
      });
  };

  let ranked = mapRanked(filteredListings);
  let completionReason: string | null = null;
  let relaxedRanking = false;

  if (ranked.length === 0 && qualityResidential.length > 0) {
    relaxedRanking = true;
    completionReason =
      "Los filtros del wizard ocultaban todo el inventario. Mostramos pisos en zona con criterios ampliados.";
    const loose = qualityResidential.filter((l) => {
      const price = Number(l.price);
      if (price < priceMin || price > priceMax) return false;
      if (norm.sourcePortals?.length && !norm.sourcePortals.includes(l.source_portal ?? "")) return false;
      return true;
    });
    ranked = mapRanked(loose, { useRawRoi: true });
  }

  await admin.from("scan_results").delete().eq("scan_id", scanId);
  if (ranked.length > 0) {
    const BATCH = 400;
    for (let i = 0; i < ranked.length; i += BATCH) {
      const slice = ranked.slice(i, i + BATCH);
      await admin.from("scan_results").insert(
        slice.map((r, j) => ({
          scan_id: scanId,
          listing_id: r.listing_id,
          rank: i + j + 1,
          roi_gross: r.roi_gross,
          rent_est: r.rent_est,
          rent_confidence: r.rent_confidence,
          rent_basis: (r as { rent_basis?: string | null }).rent_basis ?? null,
          comparables_count: r.comparables_count,
          ranking_relaxed: r.ranking_relaxed || relaxedRanking,
        }))
      );
    }
  }

  const qualityMeta =
    excludedQuality > 0
      ? { excludedCount: excludedQuality, excludedIds: qualityExcludedIds }
      : undefined;

  if (ranked.length === 0) {
    await finalizeScan(admin, scanId, {
      status: "completed_empty",
      resultTotal: 0,
      zoneTotal,
      zoneMatchingFilters,
      completionReason:
        residential.length === 0
          ? EMPTY_ZONE_NOTICE
          : "Ningún anuncio pasó los filtros y el ranking. Amplía precio, habitaciones o repite sin ROI mínimo.",
      qualityMeta,
    });
    return 0;
  }

  if (relaxedRanking && ranked.length > 0) {
    const { data: scanMeta } = await admin.from("scans").select("filters").eq("id", scanId).maybeSingle();
    const prev = (scanMeta?.filters ?? {}) as Record<string, unknown>;
    await admin
      .from("scans")
      .update({ filters: { ...prev, rankingRelaxed: true } })
      .eq("id", scanId);
  }

  if (qualityDegraded) {
    const deg =
      "Algunos controles de calidad se simplificaron por tiempo de cálculo (quality_degraded). Repite con ?rerun=1 para máxima precisión.";
    completionReason = completionReason ? `${completionReason} ${deg}` : deg;
  }

  if (excludedQuality > 0 && ranked.length > 0) {
    const note = `${excludedQuality} anuncios en zona quedaron fuera por geolocalización aproximada, precio dudoso o fuera del radio.`;
    completionReason = completionReason ? `${completionReason} ${note}` : note;
  }

  if (zoneTotal > 0 && zoneTotal < SCAN_ZONE_SOFT_WARN_BELOW && !completionReason) {
    completionReason = lowStockNotice(zoneTotal);
  }

  const minZone = Number(process.env.SCAN_MIN_ZONE_LISTINGS ?? "40");
  if (minZone > 0 && zoneTotal > 0 && zoneTotal < minZone) {
    completionReason = completionReason ?? lowStockNotice(zoneTotal);
  }

  await finalizeScan(admin, scanId, {
    status: "completed",
    resultTotal: ranked.length,
    zoneTotal,
    zoneMatchingFilters,
    completionReason,
    qualityMeta,
  });
  return ranked.length;
}