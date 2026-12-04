import type { ScanPolygon } from "@/lib/scan/types";
import { parseScanPolygon } from "@/lib/map/parse-scan-polygon";

export const SCAN_MIN_AREA_KM2 = 0.5;
export const SCAN_MAX_AREA_KM2 = 150;

/** Área aproximada en km² (proyección local; suficiente para límites de producto). */
export function polygonAreaKm2(polygon: ScanPolygon): number {
  const poly = parseScanPolygon(polygon) ?? polygon;
  const ring = poly.coordinates[0];
  if (!ring || ring.length < 4) return 0;
  const lat0 = ring.reduce((s, c) => s + c[1], 0) / ring.length;
  const latRad = (lat0 * Math.PI) / 180;
  const kmPerDegLat = 111.32;
  const kmPerDegLng = 111.32 * Math.cos(latRad);
  let area = 0;
  for (let i = 0; i < ring.length - 1; i++) {
    const [lng1, lat1] = ring[i];
    const [lng2, lat2] = ring[i + 1];
    const x1 = lng1 * kmPerDegLng;
    const y1 = lat1 * kmPerDegLat;
    const x2 = lng2 * kmPerDegLng;
    const y2 = lat2 * kmPerDegLat;
    area += x1 * y2 - x2 * y1;
  }
  return Math.abs(area) / 2;
}

export type PolygonValidation =
  | { ok: true; areaKm2: number }
  | { ok: false; code: string; message: string; areaKm2?: number };

export function validateScanPolygon(polygon: ScanPolygon): PolygonValidation {
  const poly = parseScanPolygon(polygon);
  if (!poly?.coordinates?.[0]?.length || poly.coordinates[0].length < 4) {
    return {
      ok: false,
      code: "POLYGON_INVALID",
      message: "El polígono no es válido. Cierra la zona con al menos tres vértices.",
    };
  }
  const areaKm2 = polygonAreaKm2(poly);
  if (areaKm2 < SCAN_MIN_AREA_KM2) {
    return {
      ok: false,
      code: "POLYGON_TOO_SMALL",
      message: `Zona demasiado pequeña (~${areaKm2.toFixed(2)} km²). Mínimo ~${SCAN_MIN_AREA_KM2} km².`,
      areaKm2,
    };
  }
  if (areaKm2 > SCAN_MAX_AREA_KM2) {
    return {
      ok: false,
      code: "POLYGON_TOO_LARGE",
      message: `Zona demasiado grande (~${areaKm2.toFixed(0)} km²). Máximo ~${SCAN_MAX_AREA_KM2} km²; reduce el radio o dibuja un área más pequeña.`,
      areaKm2,
    };
  }
  return { ok: true, areaKm2 };
}