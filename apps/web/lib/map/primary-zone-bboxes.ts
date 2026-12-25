/** Alineado con `scripts/ops/precompute-map-zones.mjs` (zoom 14). */
export const MAP_PRIMARY_ZONE_BBOXES: Record<
  string,
  { minLng: number; minLat: number; maxLng: number; maxLat: number }
> = {
  Madrid: { minLng: -3.85, minLat: 40.3, maxLng: -3.5, maxLat: 40.52 },
  Barcelona: { minLng: 2.05, minLat: 41.3, maxLng: 2.3, maxLat: 41.5 },
  Valencia: { minLng: -0.45, minLat: 39.4, maxLng: -0.28, maxLat: 39.52 },
  Sevilla: { minLng: -6.05, minLat: 37.32, maxLng: -5.9, maxLat: 37.45 },
  Bilbao: { minLng: -3.0, minLat: 43.22, maxLng: -2.85, maxLat: 43.3 },
  Málaga: { minLng: -4.52, minLat: 36.68, maxLng: -4.36, maxLat: 36.76 },
  Zaragoza: { minLng: -1.0, minLat: 41.6, maxLng: -0.8, maxLat: 41.72 },
  Alicante: { minLng: -0.6, minLat: 38.3, maxLng: -0.42, maxLat: 39.4 },
};

export function mapZoneCacheKey(
  b: { minLng: number; minLat: number; maxLng: number; maxLat: number },
  zoom: number | string
): string {
  return `${b.minLng.toFixed(3)},${b.minLat.toFixed(3)},${b.maxLng.toFixed(3)},${b.maxLat.toFixed(3)},${zoom}`;
}

function center(b: { minLng: number; minLat: number; maxLng: number; maxLat: number }) {
  return { lng: (b.minLng + b.maxLng) / 2, lat: (b.minLat + b.maxLat) / 2 };
}

function pointInBbox(
  lng: number,
  lat: number,
  b: { minLng: number; minLat: number; maxLng: number; maxLat: number }
): boolean {
  return lng >= b.minLng && lng <= b.maxLng && lat >= b.minLat && lat <= b.maxLat;
}

/** Ciudad principal cuya caché conviene reutilizar si el bbox exacto no está materializado. */
export function nearestPrimaryZoneCacheKey(
  minLng: number,
  minLat: number,
  maxLng: number,
  maxLat: number,
  zoom: number | string
): string | null {
  const c = center({ minLng, minLat, maxLng, maxLat });
  let bestKey: string | null = null;
  let bestScore = Infinity;
  for (const zone of Object.values(MAP_PRIMARY_ZONE_BBOXES)) {
    const zc = center(zone);
    let score = (c.lng - zc.lng) ** 2 + (c.lat - zc.lat) ** 2;
    if (pointInBbox(c.lng, c.lat, zone)) score *= 0.25;
    if (score < bestScore) {
      bestScore = score;
      bestKey = mapZoneCacheKey(zone, zoom);
    }
  }
  return bestKey;
}