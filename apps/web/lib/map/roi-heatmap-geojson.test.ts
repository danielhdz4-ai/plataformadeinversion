import { describe, expect, it } from "vitest";
import { buildRoiHeatmapGeoJson } from "./roi-heatmap-geojson";

describe("buildRoiHeatmapGeoJson", () => {
  it("emite puntos con mediana ROI", () => {
    const fc = buildRoiHeatmapGeoJson([
      { postalCode: "08003", lng: 2.19, lat: 41.38, medianRoi: 7.2, listingCount: 12 },
    ]);
    expect(fc.features).toHaveLength(1);
    expect(fc.features[0].properties?.medianRoi).toBe(7.2);
    expect(fc.features[0].geometry).toEqual({ type: "Point", coordinates: [2.19, 41.38] });
  });
});