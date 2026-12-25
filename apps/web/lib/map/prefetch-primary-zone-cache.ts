import { MAP_PRIMARY_ZONE_BBOXES } from "@/lib/map/primary-zone-bboxes";

export { MAP_PRIMARY_ZONE_BBOXES };

function bboxIntersects(
  a: { minLng: number; minLat: number; maxLng: number; maxLat: number },
  b: { minLng: number; minLat: number; maxLng: number; maxLat: number }
): boolean {
  return !(a.maxLng < b.minLng || a.minLng > b.maxLng || a.maxLat < b.minLat || a.minLat > b.maxLat);
}

/**
 * Calienta `map_zone_cache` vía API (best-effort) cuando el viewport del usuario solapa Madrid/Valencia.
 */
/** Precalienta en serie (menos pico en Supabase / instancias frías). */
export async function prefetchPrimaryMapZoneCaches(
  bbox: [number, number, number, number],
  zoom = 14
): Promise<void> {
  if (typeof window === "undefined") return;
  const [minLng, minLat, maxLng, maxLat] = bbox;
  const view = { minLng, minLat, maxLng, maxLat };
  for (const zone of Object.values(MAP_PRIMARY_ZONE_BBOXES)) {
    if (!bboxIntersects(view, zone)) continue;
    const q = `minLng=${zone.minLng}&minLat=${zone.minLat}&maxLng=${zone.maxLng}&maxLat=${zone.maxLat}&zoom=${zoom}`;
    try {
      await fetch(`/api/map/listings?${q}`, { credentials: "include" });
    } catch {
      /* best-effort */
    }
  }
}