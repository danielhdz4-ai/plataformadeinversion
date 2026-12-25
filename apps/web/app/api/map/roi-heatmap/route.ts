import { fetchRoiHeatmapByCp } from "@/lib/map/roi-heatmap.server";
import { requireAppUserPrivileged } from "@/lib/supabase/request-client";
import { NextRequest, NextResponse } from "next/server";

const MIN_ZOOM = 7;
const MAX_ZOOM = 12.5;

export async function GET(req: NextRequest) {
  const auth = await requireAppUserPrivileged();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error, code: "AUTH" }, { status: auth.status });
  }

  const p = req.nextUrl.searchParams;
  const minLng = Number(p.get("minLng"));
  const minLat = Number(p.get("minLat"));
  const maxLng = Number(p.get("maxLng"));
  const maxLat = Number(p.get("maxLat"));
  const zoom = p.get("zoom") != null ? Number(p.get("zoom")) : null;

  if ([minLng, minLat, maxLng, maxLat].some((n) => Number.isNaN(n))) {
    return NextResponse.json({ error: "Invalid bbox", code: "VALIDATION" }, { status: 400 });
  }

  if (zoom != null && (zoom < MIN_ZOOM || zoom > MAX_ZOOM)) {
    return NextResponse.json({
      type: "FeatureCollection",
      features: [],
      hint: "heatmap_zoom",
      minZoom: MIN_ZOOM,
      maxZoom: MAX_ZOOM,
    });
  }

  const supabase = auth.supabase;
  const { geojson, cells, error } = await fetchRoiHeatmapByCp(supabase, {
    minLng,
    minLat,
    maxLng,
    maxLat,
  });

  if (error) {
    const missingFn = /roi_heatmap_by_cp_in_bbox|schema cache/i.test(error);
    return NextResponse.json(
      {
        error: missingFn ? "Heatmap no disponible (migración pendiente en Supabase)." : error,
        code: missingFn ? "SCHEMA" : "DB",
        type: "FeatureCollection",
        features: [],
      },
      { status: missingFn ? 503 : 500 }
    );
  }

  return NextResponse.json({
    ...geojson,
    cells: cells.map((c) => ({
      cp: c.postalCode,
      medianRoi: c.medianRoi,
      n: c.listingCount,
    })),
  });
}