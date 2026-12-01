import { filtersToUrlSearchParams } from "@/lib/filters/url-sync";
import type { ScanRunFilters } from "@/lib/scan/bedroom-filter";
import { polygonBounds } from "@/lib/map/polygon-bounds";
import type { ScanPolygon } from "@/lib/scan/types";

export type ScanZoneLocation = {
  lat: number;
  lng: number;
  radiusKm: number;
  /** Etiqueta de lugar (geocoding). */
  q?: string | null;
  cp?: string | null;
};

export function cpFromScanPlaceLabel(label: string | null | undefined): string | null {
  if (!label) return null;
  return /CP\s*(\d{5})/i.exec(label)?.[1] ?? null;
}

export function appendScanZoneToParams(p: URLSearchParams, zone: ScanZoneLocation | null | undefined): void {
  if (!zone) return;
  p.set("lat", String(zone.lat));
  p.set("lng", String(zone.lng));
  if (zone.radiusKm > 0) p.set("radiusKm", String(zone.radiusKm));
  if (zone.q?.trim()) p.set("q", zone.q.trim());
  if (zone.cp?.length === 5) p.set("cp", zone.cp);
  p.set("from", "scan");
}

export function parseScanZoneFromParams(params: URLSearchParams): ScanZoneLocation | null {
  const lat = Number(params.get("lat"));
  const lng = Number(params.get("lng"));
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  const radiusKm = Number(params.get("radiusKm"));
  const cp = params.get("cp")?.replace(/\D/g, "").slice(0, 5) ?? null;
  return {
    lat,
    lng,
    radiusKm: Number.isFinite(radiusKm) && radiusKm > 0 ? radiusKm : 2,
    q: params.get("q"),
    cp: cp?.length === 5 ? cp : null,
  };
}

export function hrefWithScanZone(
  basePath: "/app/explorar" | "/app/oportunidades",
  filters: ScanRunFilters,
  zone: ScanZoneLocation | null | undefined
): string {
  const p = filtersToUrlSearchParams(filters);
  appendScanZoneToParams(p, zone);
  const q = p.toString();
  return q ? `${basePath}?${q}` : basePath;
}

/** Centro aproximado del polígono (promedio del anillo exterior). */
export function polygonCentroid(poly: ScanPolygon): { lat: number; lng: number } | null {
  const ring = poly.coordinates[0];
  if (!ring?.length) return null;
  let lng = 0;
  let lat = 0;
  let n = 0;
  for (const c of ring) {
    if (c.length < 2) continue;
    lng += c[0]!;
    lat += c[1]!;
    n++;
  }
  if (!n) return null;
  return { lng: lng / n, lat: lat / n };
}

/** Radio (km) a partir del bbox del polígono dibujado. */
export function radiusKmFromPolygon(poly: ScanPolygon): number {
  const [[minLng, minLat], [maxLng, maxLat]] = polygonBounds(poly);
  const midLat = (minLat + maxLat) / 2;
  const dLngKm = Math.abs(maxLng - minLng) * 111 * Math.cos((midLat * Math.PI) / 180);
  const dLatKm = Math.abs(maxLat - minLat) * 111;
  const half = Math.max(dLngKm, dLatKm) / 2;
  return Math.min(15, Math.max(0.4, half * 1.15));
}

export type ScanWizardZoneInput = {
  center: { lng: number; lat: number } | null;
  polygon: ScanPolygon | null;
  radiusKm: number;
  placeLabel: string | null;
  zoneMode: "search" | "draw" | "near";
};

/** Zona serializable para enlaces Explorar/Oportunidades desde el wizard de scan. */
export function scanZoneFromWizard(input: ScanWizardZoneInput): ScanZoneLocation | null {
  const cp = cpFromScanPlaceLabel(input.placeLabel);
  if (input.center) {
    return {
      lat: input.center.lat,
      lng: input.center.lng,
      radiusKm: input.radiusKm,
      q: input.placeLabel,
      cp,
    };
  }
  if (input.polygon && input.zoneMode === "draw") {
    const c = polygonCentroid(input.polygon);
    if (!c) return null;
    return {
      lat: c.lat,
      lng: c.lng,
      radiusKm: radiusKmFromPolygon(input.polygon),
      q: input.placeLabel ?? "Zona dibujada",
      cp,
    };
  }
  return null;
}