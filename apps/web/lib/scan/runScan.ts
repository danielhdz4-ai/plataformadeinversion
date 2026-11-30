import { resolveDisplayGrossRoiPct } from "@/lib/listing/gross-roi";
import { resolveRentEstMonthly } from "@/lib/listing/rent-est";
import { isResidentialPropertyKind } from "@/lib/listing/residential-kind";
import { scanOperationUsesRoi } from "@/lib/investment/operations";
import { applyBathroomFilter, applyBedroomFilter, type ScanRunFilters } from "@/lib/scan/bedroom-filter";
import { listingMatchesScanFilters, normalizeScanFilters } from "@/lib/scan/apply-scan-filters";
import { notifyScanCompleteIfRequested } from "@/lib/email/scan-complete";
import { createAdminClient } from "@/lib/supabase/admin";
import { parseScanPolygon } from "@/lib/map/parse-scan-polygon";
import type { ScanPolygon } from "@/lib/scan/types";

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
  const geojson = JSON.stringify(poly);
  const { data: inPoly, error: polyErr } = await admin.rpc("listings_in_polygon", {
    geojson,
  });

  if (polyErr) {
    throw new Error(`Consulta de polígono fallida: ${polyErr.message}`);
  }
  const inPolyRows = (inPoly ?? []) as { id: string }[];
  const ids = inPolyRows.map((r) => r.id);
  if (ids.length === 0) {
    await admin.from("scans").update({ status: "completed", progress_pct: 100 }).eq("id", scanId);
    await notifyScanCompleteIfRequested(scanId);
    return 0;
  }

  let q = admin
    .from("listings")
    .select("id, price, bedrooms, bathrooms, sqm, property_kind, source_portal")
    .in("id", ids)
    .eq("status", "active")
    .eq("operation", "sale")
    .gte("price", priceMin)
    .lte("price", priceMax);

  if (norm.sourcePortals?.length) {
    q = q.in("source_portal", norm.sourcePortals);
  }

  q = applyBedroomFilter(q, norm);
  q = applyBathroomFilter(q, norm);

  const { data: listings, error } = await q;
  if (error) throw error;

  const listingIds = (listings ?? []).map((l) => l.id as string);
  const { data: investments } = await admin
    .from("listing_investment")
    .select("listing_id, rent_est, roi_gross, rent_confidence, comparables_count")
    .in("listing_id", listingIds);

  const invMap = new Map(
    (investments ?? []).map((i) => [
      i.listing_id as string,
      i as {
        rent_est: number | null;
        roi_gross: number | null;
        rent_confidence: string | null;
        comparables_count: number | null;
      },
    ])
  );

  const useRoi = scanOperationUsesRoi(operation);
  const minRoi = norm.minRoiGross ?? 0;

  const filteredListings = (listings ?? []).filter((l) => {
    if (!isResidentialPropertyKind(l.property_kind as string | null)) return false;
    if (
      !listingMatchesScanFilters(
        {
          price: Number(l.price),
          bedrooms: l.bedrooms as number | null,
          bathrooms: l.bathrooms as number | null,
          sqm: l.sqm as number | null,
          source_portal: l.source_portal as string | null,
        },
        norm
      )
    ) {
      return false;
    }
    if (!useRoi) return true;
    const inv = invMap.get(l.id as string);
    const price = Number(l.price);
    const rent = resolveRentEstMonthly(price, inv?.rent_est ?? null);
    const roi = resolveDisplayGrossRoiPct(price, rent, inv?.roi_gross ?? null, {
      rent_confidence: inv?.rent_confidence ?? null,
      comparables_count: inv?.comparables_count ?? null,
    });
    if (norm.onlyWithRoi && (roi == null || roi <= 0)) return false;
    if (minRoi > 0 && (roi == null || roi < minRoi)) return false;
    return true;
  });

  const mapRanked = (
    rows: typeof filteredListings,
    opts?: { useRawRoi?: boolean }
  ) =>
    rows
      .map((l) => {
        const price = Number(l.price);
        const inv = invMap.get(l.id as string);
        if (!useRoi) {
          return { listing_id: l.id as string, roi_gross: 0, price };
        }
        const rent = resolveRentEstMonthly(price, inv?.rent_est ?? null);
        const roi = opts?.useRawRoi
          ? Number(inv?.roi_gross) > 0 && Number(inv?.roi_gross) <= 50
            ? Number(inv?.roi_gross)
            : resolveDisplayGrossRoiPct(price, rent, inv?.roi_gross ?? null, {
                rent_confidence: inv?.rent_confidence ?? null,
                comparables_count: inv?.comparables_count ?? null,
              }) ?? 0
          : (resolveDisplayGrossRoiPct(price, rent, inv?.roi_gross ?? null, {
              rent_confidence: inv?.rent_confidence ?? null,
              comparables_count: inv?.comparables_count ?? null,
            }) ?? 0);
        return { listing_id: l.id as string, roi_gross: roi, price };
      })
      .sort((a, b) => (useRoi ? b.roi_gross - a.roi_gross : a.price - b.price));

  let ranked = mapRanked(filteredListings);
  let relaxedRanking = false;

  /** Nunca devolver ranking vacío si hay ventas en el polígono: relajamos filtros ROI/habitaciones. */
  if (ranked.length === 0 && (listings ?? []).length > 0) {
    relaxedRanking = true;
    const loose = (listings ?? []).filter((l) =>
      isResidentialPropertyKind(l.property_kind as string | null)
    );
    ranked = mapRanked(loose, { useRawRoi: true });
  }

  if (ranked.length === 0 && ids.length > 0) {
    relaxedRanking = true;
    let q2 = admin
      .from("listings")
      .select("id, price, bedrooms, bathrooms, sqm, property_kind, source_portal")
      .in("id", ids)
      .eq("status", "active")
      .eq("operation", "sale")
      .gte("price", priceMin)
      .lte("price", priceMax);
    if (norm.sourcePortals?.length) {
      q2 = q2.in("source_portal", norm.sourcePortals);
    }
    const { data: looseRows } = await q2;
    const looseListings = (looseRows ?? []).filter((l) =>
      isResidentialPropertyKind(l.property_kind as string | null)
    );
    const looseIds = looseListings.map((l) => l.id as string);
    if (looseIds.length) {
      const { data: inv2 } = await admin
        .from("listing_investment")
        .select("listing_id, rent_est, roi_gross, rent_confidence, comparables_count")
        .in("listing_id", looseIds);
      for (const i of inv2 ?? []) {
        invMap.set(i.listing_id as string, {
          rent_est: (i.rent_est as number | null) ?? null,
          roi_gross: (i.roi_gross as number | null) ?? null,
          rent_confidence: (i.rent_confidence as string | null) ?? null,
          comparables_count: (i.comparables_count as number | null) ?? null,
        });
      }
      ranked = mapRanked(looseListings as typeof filteredListings, { useRawRoi: true });
    }
  }

  await admin.from("scan_results").delete().eq("scan_id", scanId);
  if (ranked.length > 0) {
    await admin.from("scan_results").insert(
      ranked.map((r, i) => ({
        scan_id: scanId,
        listing_id: r.listing_id,
        rank: i + 1,
        roi_gross: r.roi_gross,
      }))
    );
  }

  if (relaxedRanking && ranked.length > 0) {
    await admin
      .from("scans")
      .update({
        error_message:
          "Los filtros del wizard ocultaban todo el inventario. Mostramos pisos en zona con criterios ampliados; ajusta filtros o ROI mínimo para acotar.",
      })
      .eq("id", scanId);
  }

  const minZone = Number(process.env.SCAN_MIN_ZONE_LISTINGS ?? "40");
  if (minZone > 0 && ids.length > 0) {
    const { count: inZoneCount } = await admin
      .from("listings")
      .select("id", { count: "exact", head: true })
      .in("id", ids)
      .eq("status", "active")
      .eq("operation", "sale");
    if ((inZoneCount ?? 0) < minZone) {
      await admin
        .from("scans")
        .update({
          error_message: `Inventario bajo en zona (${inZoneCount ?? 0} ventas en polígono). El scan importó datos de portales; repite en 2–5 min o amplía el radio.`,
        })
        .eq("id", scanId);
    }
  }

  await admin.from("scans").update({ status: "completed", progress_pct: 100 }).eq("id", scanId);
  await notifyScanCompleteIfRequested(scanId);
  return ranked.length;
}
