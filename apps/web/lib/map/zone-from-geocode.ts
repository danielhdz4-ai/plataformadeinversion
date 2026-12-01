import { cpFromGeocodeLabel, type GeocodeHit } from "@/lib/map/geocode-spain";
import { radiusFromBbox } from "@/lib/map/cp-zone-stock";

export type GeocodeZone = {
  lat: number;
  lng: number;
  cp: string | null;
  radiusM: number;
  label: string;
  bbox: [number, number, number, number] | null;
};

/** Área de feed (Oportunidades / Explorar) a partir de un resultado de geocode. */
export function zoneFromGeocodeHit(hit: GeocodeHit): GeocodeZone {
  const cp = cpFromGeocodeLabel(hit.label);
  return {
    lat: hit.lat,
    lng: hit.lng,
    cp,
    radiusM: radiusFromBbox(hit.bbox, cp ? 5500 : 6500),
    label: hit.label,
    bbox: hit.bbox,
  };
}