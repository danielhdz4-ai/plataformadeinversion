import type { SupabaseClient } from "@supabase/supabase-js";

export type MapBboxRow = {
  id: string;
  lng: number;
  lat: number;
  roi_gross: number | null;
  price: number;
  geocode_quality?: number;
  rent_confidence?: string | null;
  source_portal?: string | null;
  title?: string | null;
  source_url?: string | null;
  city?: string | null;
  thumbnail_url?: string | null;
  bedrooms?: number | null;
  bathrooms?: number | null;
  sqm?: number | null;
  property_kind?: string | null;
  scraped_at?: string | null;
  is_opportunity?: boolean | null;
  opportunity_score?: number | null;
  rent_est?: number | null;
  comparables_count?: number | null;
};

export const MAP_LISTINGS_LIMIT = 200;
/** 1 sola consulta: 400 cubre el cupo de ciudad + portal sin segunda ronda. */
export const MAP_LISTINGS_FETCH = 400;

export function mapRowHasCardColumns(row: MapBboxRow): boolean {
  return row.source_portal != null || row.thumbnail_url != null || row.title != null;
}

/** ~grados²; bbox de toda España supera esto → timeout en RPC. */
export const MAP_BBOX_MAX_AREA_DEG2 = 85;
export const MAP_BBOX_MAX_SPAN_DEG = 18;

export function bboxTooLargeForMap(bbox: {
  minLng: number;
  minLat: number;
  maxLng: number;
  maxLat: number;
}): boolean {
  const spanLng = Math.abs(bbox.maxLng - bbox.minLng);
  const spanLat = Math.abs(bbox.maxLat - bbox.minLat);
  if (spanLng > MAP_BBOX_MAX_SPAN_DEG || spanLat > MAP_BBOX_MAX_SPAN_DEG) return true;
  return spanLng * spanLat > MAP_BBOX_MAX_AREA_DEG2;
}

export const MAP_PORTALS = [
  "kelify",
  "idealista",
  "pisos_com",
  "hipoges",
  "solvia",
  "fotocasa",
  "habitaclia",
] as const;

type RpcArgs = {
  min_lng: number;
  min_lat: number;
  max_lng: number;
  max_lat: number;
  max_rows: number;
  portal_filter?: string;
};

/** Top-N por ROI en un solo portal domina el mapa; pedimos cupo por fuente. */
export type MapBboxLoadOptions = {
  portals?: string[];
  priceMin?: number;
  priceMax?: number;
};

export async function loadMapListingsInBbox(
  supabase: SupabaseClient,
  bbox: { minLng: number; minLat: number; maxLng: number; maxLat: number },
  options: MapBboxLoadOptions = {}
): Promise<{ rows: MapBboxRow[]; error?: string }> {
  const portalList =
    options.portals?.length ?
      MAP_PORTALS.filter((p) => options.portals!.includes(p))
    : [...MAP_PORTALS];
  const activePortals = portalList.length ? portalList : [...MAP_PORTALS];

  const defaultPerPortal = Math.max(40, Math.ceil(MAP_LISTINGS_LIMIT / activePortals.length));
  /** Más cupo a pisos.com / Kelify (suelen concentrar precios bajos). */
  const portalRowCap = (portal: string) => {
    if (portal === "pisos_com") return Math.max(defaultPerPortal, 140);
    if (portal === "kelify") return Math.max(defaultPerPortal, 100);
    return defaultPerPortal;
  };

  const merged = new Map<string, MapBboxRow>();
  let portalFilterMissing = false;

  const priceMin = options.priceMin ?? 0;
  const priceMax = options.priceMax ?? Number.MAX_SAFE_INTEGER;

  /** Plan Free Supabase: 1 RPC en lugar de 1 por portal (menos egress/logs). */
  const singleRpc = process.env.MAP_LISTINGS_SINGLE_RPC !== "0";
  if (singleRpc) {
    const { data, error } = await supabase.rpc("map_listings_in_bbox", {
      min_lng: bbox.minLng,
      min_lat: bbox.minLat,
      max_lng: bbox.maxLng,
      max_lat: bbox.maxLat,
      max_rows: MAP_LISTINGS_FETCH,
    });
    if (!error) {
      const rows = ((data ?? []) as MapBboxRow[]).filter(
        (r) => r.price >= priceMin && r.price <= priceMax
      );
      // La RPC ya viene ordenada por ROI; si está truncada, el endpoint rebalancea portales.
      return { rows };
    }
  }

  const batches = await Promise.all(
    activePortals.map(async (portal) => {
      const { data, error } = await supabase.rpc("map_listings_in_bbox", {
        min_lng: bbox.minLng,
        min_lat: bbox.minLat,
        max_lng: bbox.maxLng,
        max_lat: bbox.maxLat,
        max_rows: portalRowCap(portal),
        portal_filter: portal,
      });
      return { portal, data, error };
    })
  );

  for (const { data, error } of batches) {
    if (error) {
      if (
        error.message.includes("portal_filter") ||
        error.message.includes("Could not find the function")
      ) {
        portalFilterMissing = true;
        break;
      }
      return { rows: [], error: error.message };
    }
    for (const row of (data ?? []) as MapBboxRow[]) {
      if (row.price < priceMin || row.price > priceMax) continue;
      merged.set(row.id, row);
    }
  }

  if (portalFilterMissing) {
    const { data, error } = await supabase.rpc("map_listings_in_bbox", {
      min_lng: bbox.minLng,
      min_lat: bbox.minLat,
      max_lng: bbox.maxLng,
      max_lat: bbox.maxLat,
      max_rows: MAP_LISTINGS_FETCH,
    });
    if (error) return { rows: [], error: error.message };
    const rows = ((data ?? []) as MapBboxRow[]).filter(
      (r) => r.price >= priceMin && r.price <= priceMax
    );
    return { rows };
  }

  return { rows: [...merged.values()] };
}
