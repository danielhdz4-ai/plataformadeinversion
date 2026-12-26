import { cleanListingTitle } from "@/lib/listing/display-title";
import { resolveListingSqm } from "@/lib/listing/resolve-sqm";
import { grossRoiForDisplay } from "@/lib/listing/display-roi";
import { resolveDisplayGrossRoiPct } from "@/lib/listing/gross-roi";
import { resolveRentEstMonthly } from "@/lib/listing/rent-est";
import { resolveUnifiedRentAndGrossRoi } from "@/lib/listing/unified-rent-roi";
import { fetchSerpaviByCity } from "@/lib/listing/serpavi-query";
import { isResidentialPropertyKind } from "@/lib/listing/residential-kind";
import {
  balanceListingsByPortal,
  interleaveByPortal,
} from "@/lib/map/balance-listings-by-portal";
import {
  bboxTooLargeForMap,
  loadMapListingsInBbox,
  mapRowHasCardColumns,
  MAP_BBOX_MAX_AREA_DEG2,
  MAP_BBOX_MAX_SPAN_DEG,
  MAP_LISTINGS_FETCH,
  MAP_LISTINGS_LIMIT,
  type MapBboxRow,
} from "@/lib/map/load-bbox-listings";
import { fetchListingRowsInChunks } from "@/lib/supabase/fetch-in-chunks";
import { getCatalogDb, requireAppUserPrivileged } from "@/lib/supabase/request-client";
import { filterListings, parseMapListingFilterParams } from "@/lib/map/map-listing-filters";
import { EXPLORAR_MIN_ZOOM_FOR_BBOX } from "@/lib/map/cp-zone-stock";
import { NextRequest, NextResponse } from "next/server";
import { publicDbError } from "@/lib/ops/db-api-errors";
import { createMemoryStaleCache } from "@/lib/ops/memory-stale-cache";
import { dedupeByListingFirm } from "@/lib/listing/listing-firm-key";
import { passesMapPinQualityGate } from "@/lib/map/map-pin-quality";
import { applyCdnCacheHeaders, CDN_PUBLIC_SHORT } from "@/lib/api/cdn-cache";
import { nearestPrimaryZoneCacheKey } from "@/lib/map/primary-zone-bboxes";
import { createAdminClient } from "@/lib/supabase/admin";

async function readZoneCachePayload(
  bboxKey: string
): Promise<{ features: unknown[]; ageMs: number } | null> {
  try {
    const adminCache = createAdminClient();
    const { data: cachedZone } = await adminCache
      .from("map_zone_cache")
      .select("payload, generated_at")
      .eq("bbox_key", bboxKey)
      .maybeSingle();
    const gen = (cachedZone as { generated_at?: string } | null)?.generated_at;
    const ageMs = gen ? Date.now() - new Date(gen).getTime() : Infinity;
    const payload = (cachedZone as { payload?: { features?: unknown[] } } | null)?.payload;
    const feats = payload?.features;
    if (!Array.isArray(feats) || feats.length === 0) return null;
    return { features: feats, ageMs };
  } catch {
    return null;
  }
}

const mapPayloadCache = createMemoryStaleCache<{ features: unknown[]; totalBeforeFilter?: number }>();
const bboxResponseCache = new Map<
  string,
  { at: number; payload: { features: unknown[]; totalBeforeFilter?: number } }
>();
const BBOX_CACHE_TTL_MS = 45_000;
const BBOX_CACHE_MAX = 64;

export async function GET(req: NextRequest) {
  const auth = await requireAppUserPrivileged();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error, code: "AUTH" }, { status: auth.status });
  }

  const supabase = auth.supabase;

  const p = req.nextUrl.searchParams;
  const minLng = Number(p.get("minLng"));
  const minLat = Number(p.get("minLat"));
  const maxLng = Number(p.get("maxLng"));
  const maxLat = Number(p.get("maxLat"));
  const zoomParam = p.get("zoom") != null ? Number(p.get("zoom")) : null;
  const cpHint = p.get("cp")?.trim();
  if ([minLng, minLat, maxLng, maxLat].some((n) => Number.isNaN(n))) {
    return NextResponse.json({ error: "Invalid bbox", code: "VALIDATION" }, { status: 400 });
  }

  const spanLng = Math.abs(maxLng - minLng);
  const spanLat = Math.abs(maxLat - minLat);
  /** Puerta QA y clientes sin `zoom`: bbox urbano ≈ misma clave que precálculo (zoom 14). */
  const zoom =
    zoomParam != null && Number.isFinite(zoomParam)
      ? zoomParam
      : !cpHint && spanLng <= 0.35 && spanLat <= 0.25
        ? 14
        : null;

  const bboxKey = `${minLng.toFixed(3)},${minLat.toFixed(3)},${maxLng.toFixed(3)},${maxLat.toFixed(3)},${zoom ?? ""},${cpHint ?? ""},${p.toString()}`;
  const cachedBbox = bboxResponseCache.get(bboxKey);
  if (cachedBbox && Date.now() - cachedBbox.at < BBOX_CACHE_TTL_MS) {
    const hit = NextResponse.json(cachedBbox.payload);
    applyCdnCacheHeaders(hit, CDN_PUBLIC_SHORT);
    return hit;
  }

  if (!cpHint && zoom != null && zoom < EXPLORAR_MIN_ZOOM_FOR_BBOX) {
    return NextResponse.json({
      features: [],
      hint: "importa_un_cp_o_acerca_el_mapa",
      minZoom: EXPLORAR_MIN_ZOOM_FOR_BBOX,
    });
  }

  if (bboxTooLargeForMap({ minLng, minLat, maxLng, maxLat })) {
    return NextResponse.json({
      features: [],
      hint: "bbox_demasiado_grande",
      maxSpanDeg: MAP_BBOX_MAX_SPAN_DEG,
      maxAreaDeg2: MAP_BBOX_MAX_AREA_DEG2,
      degraded: true,
    });
  }

  const mapFiltersEarly = parseMapListingFilterParams(p);

  // Cache persistente por bbox (tabla `map_zone_cache`): el Scan en frío ya no recalcula
  // SERPAVI + RPC; el precálculo de zonas (workflow map-zone-warm) mantiene las principales.
  const keepNoRoiEarly = p.get("onlyWithRoi") === "0";
  const dbCacheEligible =
    !mapFiltersEarly && !cpHint && !keepNoRoiEarly && zoom != null && zoom >= EXPLORAR_MIN_ZOOM_FOR_BBOX;
  const zoneKey = `${minLng.toFixed(3)},${minLat.toFixed(3)},${maxLng.toFixed(3)},${maxLat.toFixed(3)},${zoom ?? ""}`;
  const MAP_ZONE_CACHE_FRESH_MS = 30 * 60_000;
  const MAP_ZONE_CACHE_STALE_MS = 7 * 24 * 60 * 60_000;
  let staleZonePayload: { features: unknown[] } | null = null;
  let staleZoneAgeMs = Infinity;
  if (dbCacheEligible && zoom != null) {
    const exact = await readZoneCachePayload(zoneKey);
    if (exact && exact.ageMs < MAP_ZONE_CACHE_STALE_MS) {
      if (exact.ageMs < MAP_ZONE_CACHE_FRESH_MS) {
        const hit = NextResponse.json({ features: exact.features });
        applyCdnCacheHeaders(hit, CDN_PUBLIC_SHORT);
        return hit;
      }
      staleZonePayload = { features: exact.features };
      staleZoneAgeMs = exact.ageMs;
    } else {
      const nearKey = nearestPrimaryZoneCacheKey(minLng, minLat, maxLng, maxLat, zoom);
      if (nearKey && nearKey !== zoneKey) {
        const near = await readZoneCachePayload(nearKey);
        if (near && near.ageMs < MAP_ZONE_CACHE_STALE_MS) {
          const hit = NextResponse.json({
            features: near.features,
            stale: true,
            cacheAgeMs: near.ageMs,
            hint: "nearest_primary_zone_cache",
            cacheKey: nearKey,
          });
          applyCdnCacheHeaders(hit, CDN_PUBLIC_SHORT);
          return hit;
        }
      }
    }
  }

  if (staleZonePayload) {
    const hit = NextResponse.json({
      ...staleZonePayload,
      stale: true,
      cacheAgeMs: staleZoneAgeMs,
    });
    applyCdnCacheHeaders(hit, CDN_PUBLIC_SHORT);
    return hit;
  }

  const { rows: loadedRows, error: loadError } = await loadMapListingsInBbox(
    supabase,
    {
      minLng,
      minLat,
      maxLng,
      maxLat,
    },
    mapFiltersEarly ?
      {
        portals: mapFiltersEarly.sourcePortals,
        priceMin: mapFiltersEarly.priceMin,
        priceMax: mapFiltersEarly.priceMax,
      }
    : {}
  );

  if (loadError) {
    const stale = mapPayloadCache.get();
    if (stale) {
      const degraded = NextResponse.json({ ...stale, stale: true, degraded: true });
      degraded.headers.set("Cache-Control", CDN_PUBLIC_SHORT);
      return degraded;
    }
    return NextResponse.json(
      {
        features: [],
        error: publicDbError("api/map/listings", loadError),
        code: "DB",
        degraded: true,
      },
      { status: 200 }
    );
  }

  let rows = loadedRows;
  if (rows.length > 0) {
    try {
      const adminActive = createAdminClient();
      const { data: activeRows } = await adminActive
        .from("listings")
        .select("id")
        .in(
          "id",
          rows.map((r) => r.id)
        )
        .eq("status", "active");
      const active = new Set((activeRows ?? []).map((r) => String(r.id)));
      if (active.size > 0) rows = rows.filter((r) => active.has(r.id));
    } catch {
      /* sin service role: quedan solo los visibles por RLS */
    }
  }
  if (zoom != null && zoom >= 14) {
    rows = rows.filter((r) => (r.geocode_quality ?? 1) < 5);
  }
  const droppedInactive = loadedRows.length - rows.length;

  type ListingMetaRow = {
    id: string;
    source_portal: string | null;
    title: string | null;
    source_url: string | null;
    city: string | null;
    thumbnail_url: string | null;
    bedrooms: number | null;
    bathrooms: number | null;
    sqm: number | null;
    property_kind: string | null;
    scraped_at: string | null;
    status?: string | null;
    is_opportunity: boolean | null;
    opportunity_score: number | null;
    rent_est?: number | null;
    rent_confidence?: string | null;
    comparables_count?: number | null;
    listing_investment:
      | {
          rent_est: number | null;
          rent_confidence: string | null;
          comparables_count: number | null;
        }
      | {
          rent_est: number | null;
          rent_confidence: string | null;
          comparables_count: number | null;
        }[]
      | null;
  };

  const rpcHasCards = rows.length > 0 && mapRowHasCardColumns(rows[0]!);
  type MetaLite = Omit<ListingMetaRow, "listing_investment"> & {
    listing_investment?: ListingMetaRow["listing_investment"];
  };
  const metaMap = new Map<string, MetaLite>();
  if (rpcHasCards) {
    for (const row of rows) {
      metaMap.set(row.id, {
        id: row.id,
        source_portal: row.source_portal ?? null,
        title: row.title ?? null,
        source_url: row.source_url ?? null,
        city: row.city ?? null,
        thumbnail_url: row.thumbnail_url ?? null,
        bedrooms: row.bedrooms ?? null,
        bathrooms: row.bathrooms ?? null,
        sqm: row.sqm ?? null,
        property_kind: row.property_kind ?? null,
        scraped_at: row.scraped_at ?? null,
        is_opportunity: row.is_opportunity ?? null,
        opportunity_score: row.opportunity_score ?? null,
        rent_est: row.rent_est ?? null,
        rent_confidence: row.rent_confidence ?? null,
        comparables_count: row.comparables_count ?? null,
        listing_investment: null,
      });
    }
    const needsInv = rows.some((row) => {
      const conf = String(row.rent_confidence ?? "").trim();
      return conf === "" || row.rent_est == null;
    });
    if (needsInv) {
      try {
        const invMeta = await fetchListingRowsInChunks<
          Pick<ListingMetaRow, "id" | "listing_investment">
        >(
          createAdminClient(),
          "listings",
          "id, listing_investment(rent_est, rent_confidence, comparables_count)",
          rows.map((row) => row.id)
        );
        for (const m of invMeta) {
          const prev = metaMap.get(m.id);
          if (!prev) continue;
          const inv = Array.isArray(m.listing_investment)
            ? m.listing_investment[0]
            : m.listing_investment;
          metaMap.set(m.id, {
            ...prev,
            rent_est: prev.rent_est ?? (inv?.rent_est != null ? Number(inv.rent_est) : null),
            rent_confidence: prev.rent_confidence ?? inv?.rent_confidence ?? null,
            comparables_count:
              prev.comparables_count ??
              (inv?.comparables_count != null ? Number(inv.comparables_count) : null),
            listing_investment: m.listing_investment,
          });
        }
      } catch {
        /* best-effort */
      }
    }
  } else if (rows.length > 0) {
    try {
      const meta = await fetchListingRowsInChunks<ListingMetaRow>(
        supabase,
        "listings",
        "id, source_portal, title, source_url, city, thumbnail_url, bedrooms, bathrooms, sqm, property_kind, scraped_at, status, is_opportunity, opportunity_score, listing_investment(rent_est, rent_confidence, comparables_count)",
        rows.map((row) => row.id)
      );
      for (const m of meta) metaMap.set(m.id, m);
    } catch (e) {
      const message = e instanceof Error ? e.message : "Meta fetch failed";
      const stale = mapPayloadCache.get();
      if (stale) {
        const degraded = NextResponse.json({ ...stale, stale: true, degraded: true });
        degraded.headers.set("Cache-Control", CDN_PUBLIC_SHORT);
        return degraded;
      }
      return NextResponse.json(
        { features: [], error: message, code: "DB", degraded: true },
        { status: 200 }
      );
    }
  }

  const residentialRows = rows.filter((row) => {
    const m = metaMap.get(row.id);
    return isResidentialPropertyKind(m?.property_kind ?? null);
  });

  const balancedRows = balanceListingsByPortal(
    residentialRows,
    (id) => metaMap.get(id)?.source_portal ?? undefined,
    MAP_LISTINGS_LIMIT,
    MAP_LISTINGS_FETCH
  );

  type MapFeature = {
    id: string;
    lng: number;
    lat: number;
    roi: number | null;
    price: number;
    geocodeQuality: number | null;
    rentConfidence: string | null;
    source: string | null;
    title: string | null;
    sourceUrl: string | null;
    city: string | null;
    thumbnailUrl: string | null;
    bedrooms: number | null;
    bathrooms: number | null;
    sqm: number | null;
    rentEst: number | null;
    comparablesCount: number | null;
    scrapedAt: string | null;
    isOpportunity: boolean;
    opportunityScore: number | null;
  };

  const features: MapFeature[] = balancedRows.map(
    (row: MapBboxRow) => {
      const m = metaMap.get(row.id) as ListingMetaRow | undefined;
      const inv = m?.listing_investment as
        | {
            rent_est?: number;
            rent_confidence?: string | null;
            comparables_count?: number | null;
          }
        | {
            rent_est?: number;
            rent_confidence?: string | null;
            comparables_count?: number | null;
          }[]
        | null;
      const invRow = Array.isArray(inv) ? inv[0] : inv;
      const metaRow = m;
      const rentRaw =
        row.rent_est != null
          ? Number(row.rent_est)
          : metaRow?.rent_est != null
            ? Number(metaRow.rent_est)
            : invRow?.rent_est != null
              ? Number(invRow.rent_est)
              : null;
      const rent = resolveRentEstMonthly(row.price, rentRaw);
      const rentConfidence: string | null =
        row.rent_confidence ?? metaRow?.rent_confidence ?? invRow?.rent_confidence ?? null;
      const comps: number | null =
        row.comparables_count ?? metaRow?.comparables_count ?? invRow?.comparables_count ?? null;
      const roiRaw = resolveDisplayGrossRoiPct(row.price, rent, row.roi_gross, {
        rent_confidence: rentConfidence,
        comparables_count: comps,
      });
      const roi = grossRoiForDisplay(roiRaw, rentConfidence, comps, {
        salePrice: row.price,
        rentEstMonthly: rent,
      });
      return {
        id: row.id,
        lng: row.lng,
        lat: row.lat,
        roi,
        price: row.price,
        geocodeQuality: row.geocode_quality ?? null,
        rentConfidence,
        source: m?.source_portal ?? null,
        title: cleanListingTitle(m?.title ?? null, m?.property_kind ?? null),
        sourceUrl: m?.source_url ?? null,
        city: m?.city ?? null,
        thumbnailUrl: m?.thumbnail_url ?? null,
        bedrooms: m?.bedrooms ?? null,
        bathrooms: m?.bathrooms ?? null,
        sqm: resolveListingSqm(m?.sqm ?? null, m?.title ?? null),
        rentEst: rent ?? null,
        comparablesCount: comps,
        scrapedAt: m?.scraped_at ?? null,
        isOpportunity: Boolean(m?.is_opportunity),
        opportunityScore: m?.opportunity_score != null ? Number(m.opportunity_score) : null,
      };
    }
  );

  // Scan: sin ROI real no se devuelve punto (antes ~92 % sin ROI en producción).
  // `onlyWithRoi=0` permite pedir el mapa completo de anuncios (browse sin ROI).
  const keepNoRoi = p.get("onlyWithRoi") === "0";

  // (2) Cobertura Scan: muchos puntos quedan sin ROI porque su renta era el techo sintético
  // (0.0065×precio). Recalculamos con SERPAVI municipal por ciudad antes de descartar.
  if (!keepNoRoi) {
    const missingIdx: number[] = [];
    for (let i = 0; i < features.length; i++) {
      const f = features[i];
      if ((f.roi == null || !Number.isFinite(f.roi) || f.roi <= 0) && f.city && f.sqm) {
        missingIdx.push(i);
      }
    }
    if (missingIdx.length) {
      try {
        const supabase = getCatalogDb();
        const serpaviByCity = await fetchSerpaviByCity(
          supabase,
          missingIdx.map((i) => features[i].city)
        );
        for (const i of missingIdx) {
          const f = features[i];
          const s = f.city ? serpaviByCity.get(f.city) : undefined;
          if (!s) continue;
          const unified = resolveUnifiedRentAndGrossRoi({
            price: f.price,
            sqm: f.sqm,
            storedRent: null, // la renta almacenada era el techo sintético; usar SERPAVI
            storedRoiGross: null,
            serpavi: s,
          });
          if (unified && unified.grossRoiPct > 0 && unified.grossRoiPct <= 50) {
            features[i] = {
              ...f,
              roi: unified.grossRoiPct,
              rentEst: unified.rentMonthly,
              rentConfidence: "serpavi",
            };
          }
        }
      } catch {
        // Fallback best-effort: si SERPAVI falla, se mantiene el filtro sin ROI.
      }
    }
  }
  const beforeQuality = keepNoRoi
    ? features
    : features.filter((f) => f.roi != null && Number.isFinite(f.roi) && f.roi > 0 && f.roi <= 50);
  const scanFeatures = keepNoRoi
    ? beforeQuality
    : beforeQuality.filter((f) =>
        passesMapPinQualityGate({
          roi: f.roi,
          rentEst: f.rentEst,
          rentConfidence: f.rentConfidence,
          comparablesCount: f.comparablesCount,
        })
      );
  const droppedQuality = beforeQuality.length - scanFeatures.length;

  const firmDeduped = dedupeByListingFirm(
    scanFeatures.map((f) => ({
      ...f,
      city: f.city,
      price: f.price,
      sqm: f.sqm,
      bedrooms: f.bedrooms,
    }))
  );
  const droppedDuplicate = scanFeatures.length - firmDeduped.length;

  let interleaved = interleaveByPortal(firmDeduped, (f) => f.source);

  if (!keepNoRoi && interleaved.length === 0 && beforeQuality.length > 0) {
    const rescue = beforeQuality.filter(
      (f) =>
        f.roi != null &&
        Number.isFinite(f.roi) &&
        f.roi > 0 &&
        f.roi <= 7.8 &&
        f.rentEst != null &&
        Number.isFinite(f.rentEst) &&
        f.rentEst >= 150
    );
    if (rescue.length > 0) {
      interleaved = interleaveByPortal(
        dedupeByListingFirm(
          rescue.map((f) => ({
            ...f,
            city: f.city,
            price: f.price,
            sqm: f.sqm,
            bedrooms: f.bedrooms,
          }))
        ).slice(0, MAP_LISTINGS_LIMIT),
        (f) => f.source
      );
    }
  }

  const mapFilters = mapFiltersEarly;
  if (mapFilters) {
    interleaved = filterListings(
      interleaved.map((f) => ({
        ...f,
        source_portal: f.source,
        rentConfidence: f.rentConfidence,
      })),
      mapFilters
    );
  }

  const payload = {
    features: interleaved,
    totalBeforeFilter: mapFilters ? firmDeduped.length : undefined,
    droppedNoRoi: keepNoRoi ? 0 : features.length - beforeQuality.length,
    droppedQuality,
    droppedInactive,
    droppedDuplicate,
    shownCount: interleaved.length,
  };
  mapPayloadCache.set(payload);
  if (bboxResponseCache.size >= BBOX_CACHE_MAX) {
    const oldest = bboxResponseCache.keys().next().value;
    if (oldest) bboxResponseCache.delete(oldest);
  }
  bboxResponseCache.set(bboxKey, { at: Date.now(), payload });
  // Persistimos el bbox calculado (sin filtros) para que la próxima función/instancia en
  // frío lo sirva al instante. Best-effort: no bloquea la respuesta.
  if (dbCacheEligible) {
    void createAdminClient()
      .from("map_zone_cache")
      .upsert(
        {
          bbox_key: zoneKey,
          payload,
          features_count: interleaved.length,
          generated_at: new Date().toISOString(),
        },
        { onConflict: "bbox_key" }
      )
      .then(
        () => {},
        () => {}
      );
  }
  const res = NextResponse.json(payload);
  applyCdnCacheHeaders(res, CDN_PUBLIC_SHORT);
  return res;
}
