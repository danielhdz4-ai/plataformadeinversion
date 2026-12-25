/** Bboxes alineados con `scripts/ops/precompute-map-zones.mjs` (zoom 14). */
export const MAP_PRIMARY_ZONE_BBOXES: Record<
  string,
  { minLng: number; minLat: number; maxLng: number; maxLat: number }
> = {
  Madrid: { minLng: -3.85, minLat: 40.3, maxLng: -3.5, maxLat: 40.52 },
  Valencia: { minLng: -0.45, minLat: 39.4, maxLng: -0.28, maxLat: 39.52 },
};

function bboxIntersects(
  a: { minLng: number; minLat: number; maxLng: number; maxLat: number },
  b: { minLng: number; minLat: number; maxLng: number; maxLat: number }
): boolean {
  return !(a.maxLng < b.minLng || a.minLng > b.maxLng || a.maxLat < b.minLat || a.minLat > b.maxLat);
}

/**
 * Calienta `map_zone_cache` vía API (best-effort) cuando el viewport del usuario solapa Madrid/Valencia.
 */
export function prefetchPrimaryMapZoneCaches(
  bbox: [number, number, number, number],
  zoom = 14
): void {
  if (typeof window === "undefined") return;
  const [minLng, minLat, maxLng, maxLat] = bbox;
  const view = { minLng, minLat, maxLng, maxLat };
  for (const zone of Object.values(MAP_PRIMARY_ZONE_BBOXES)) {
    if (!bboxIntersects(view, zone)) continue;
    const q = `minLng=${zone.minLng}&minLat=${zone.minLat}&maxLng=${zone.maxLng}&maxLat=${zone.maxLat}&zoom=${zoom}`;
    void fetch(`/api/map/listings?${q}`, { credentials: "include" }).catch(() => {});
  }
}