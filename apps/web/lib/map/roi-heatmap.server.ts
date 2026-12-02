import type { SupabaseClient } from "@supabase/supabase-js";
import {
  buildRoiHeatmapGeoJson,
  type RoiHeatmapCell,
} from "@/lib/map/roi-heatmap-geojson";

export type RoiHeatmapBBox = {
  minLng: number;
  minLat: number;
  maxLng: number;
  maxLat: number;
  minListings?: number;
  maxRows?: number;
};

type RpcRow = {
  postal_code: string;
  lat: number;
  lng: number;
  median_roi: number;
  listing_count: number;
};

export async function fetchRoiHeatmapByCp(
  supabase: SupabaseClient,
  bbox: RoiHeatmapBBox
): Promise<{ cells: RoiHeatmapCell[]; geojson: ReturnType<typeof buildRoiHeatmapGeoJson>; error?: string }> {
  const { data, error } = await supabase.rpc("roi_heatmap_by_cp_in_bbox", {
    min_lng: bbox.minLng,
    min_lat: bbox.minLat,
    max_lng: bbox.maxLng,
    max_lat: bbox.maxLat,
    min_listings: bbox.minListings ?? 3,
    max_rows: bbox.maxRows ?? 120,
  });

  if (error) {
    return { cells: [], geojson: buildRoiHeatmapGeoJson([]), error: error.message };
  }

  const cells: RoiHeatmapCell[] = ((data ?? []) as RpcRow[]).map((r) => ({
    postalCode: r.postal_code,
    lng: r.lng,
    lat: r.lat,
    medianRoi: Number(r.median_roi),
    listingCount: r.listing_count,
  }));

  return { cells, geojson: buildRoiHeatmapGeoJson(cells) };
}