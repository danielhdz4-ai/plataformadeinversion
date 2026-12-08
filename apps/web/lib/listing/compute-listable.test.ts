import { ACTIVE_ENGINE_VERSION } from "@/lib/engine-v2/constants";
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
      opportunityScore: 72,
      opportunityValuationMid: 210_000,
      opportunityDiscountPct: 14,
      thumbnailUrl: "https://cdn.example/photo.jpg",
      sourcePortal: "idealista",
      engineVersion: ACTIVE_ENGINE_VERSION,
      discountVerified: true,
      dataConfidence: "A",
      needsReview: false,
    });
    expect(r.isListable).toBe(true);
    expect(r.reason).toBeNull();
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