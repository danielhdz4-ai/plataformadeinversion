import type { ScanPolygon } from "@/lib/scan/types";

/** Ray casting: punto dentro del anillo exterior del polígono de scan. */
export function pointInScanPolygon(lng: number, lat: number, polygon: ScanPolygon): boolean {
  const ring = polygon.coordinates[0];
  if (!ring?.length) return false;
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i]!;
    const [xj, yj] = ring[j]!;
    const intersect =
      yi > lat !== yj > lat && lng < ((xj - xi) * (lat - yi)) / (yj - yi + 0) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}