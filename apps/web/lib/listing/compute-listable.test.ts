import { describe, expect, it } from "vitest";
import { computeListable } from "@/lib/listing/compute-listable";

describe("computeListable", () => {
  it("acepta fila con métricas completas", () => {
    const r = computeListable({
      price: 180_000,
      sqm: 85,
      propertyKind: "flat",
      rentEst: 850,
      roiGross: 5.7,
      rentConfidence: "medium",
      comparablesCount: 6,
      opportunityScore: 72,
      opportunityValuationMid: 210_000,
      opportunityDiscountPct: 14,
      thumbnailUrl: "https://cdn.example/photo.jpg",
      sourcePortal: "idealista",
    });
    expect(r.isListable).toBe(true);
    expect(r.reason).toBeNull();
  });

  it("G2 verificado entra sin comparables si renta y ROI son válidos", () => {
    const r = computeListable({
      price: 320_000,
      sqm: 90,
      propertyKind: "flat",
      rentEst: 990,
      roiGross: 3.7,
      rentConfidence: "medium",
      comparablesCount: 0,
      opportunityScore: 78,
      opportunityValuationMid: 360_000,
      opportunityDiscountPct: 11,
      thumbnailUrl: "https://cdn.example/photo.jpg",
      sourcePortal: "idealista",
      opportunityDiscountVerified: true,
      opportunityEngineVersion: "v2-shadow-0.4.2",
      opportunityDataConfidence: "A",
      opportunityNeedsReview: false,
    });
    expect(r.isListable).toBe(true);
  });

  it("rechaza sin descuento numérico", () => {
    const r = computeListable({
      price: 180_000,
      sqm: 85,
      propertyKind: "flat",
      rentEst: 850,
      roiGross: 5.7,
      opportunityScore: 72,
      opportunityValuationMid: 210_000,
      opportunityDiscountPct: null,
    });
    expect(r.isListable).toBe(false);
    expect(r.reason).toContain("discount");
  });
});