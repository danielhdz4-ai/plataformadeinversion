import type { MapFeatureCollection } from "@/lib/map/geojson-types";

export type RoiHeatmapCell = {
  postalCode: string;
  lng: number;
  lat: number;
  medianRoi: number;
  listingCount: number;
};

/** Convierte filas RPC en puntos para capa circle de MapLibre. */
export function buildRoiHeatmapGeoJson(cells: RoiHeatmapCell[]): MapFeatureCollection {
  return {
    type: "FeatureCollection",
    features: cells.map((c) => ({
      type: "Feature",
      geometry: { type: "Point", coordinates: [c.lng, c.lat] },
      properties: {
        cp: c.postalCode,
        medianRoi: c.medianRoi,
        n: c.listingCount,
      },
    })),
  };
}