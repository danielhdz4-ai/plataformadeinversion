import { describe, expect, it } from "vitest";
import { circlePolygon } from "@/lib/map/circle-polygon";
import {
  polygonAreaKm2,
  SCAN_MAX_AREA_KM2,
  SCAN_MIN_AREA_KM2,
  validateScanPolygon,
} from "./validate-scan-polygon";

describe("validateScanPolygon", () => {
  it("acepta círculo ~2 km de radio", () => {
    const poly = circlePolygon(-3.7, 40.4, 2);
    const v = validateScanPolygon(poly);
    expect(v.ok).toBe(true);
    if (v.ok) {
      expect(v.areaKm2).toBeGreaterThan(SCAN_MIN_AREA_KM2);
      expect(v.areaKm2).toBeLessThan(SCAN_MAX_AREA_KM2);
    }
    expect(polygonAreaKm2(poly)).toBeCloseTo(Math.PI * 4, 0);
  });

  it("rechaza polígono enorme", () => {
    const poly = circlePolygon(-3.7, 40.4, 25);
    const v = validateScanPolygon(poly);
    expect(v.ok).toBe(false);
    if (!v.ok) expect(v.code).toBe("POLYGON_TOO_LARGE");
  });
});