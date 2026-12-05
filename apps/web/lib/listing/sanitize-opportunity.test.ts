import { describe, expect, it } from "vitest";
import { sanitizeOpportunityFields } from "./sanitize-opportunity";

describe("sanitizeOpportunityFields", () => {
  it("anula AS-363 verificado en lectura", () => {
    const r = sanitizeOpportunityFields({
      price: 189_000,
      sqm: 200,
      title: "AS-363, Rural",
      valuationMid: 487_189,
      discountConservativePct: 61,
      discountVerified: true,
      valuationConfidence: "B",
      dataConfidence: "C",
      needsReview: true,
      operationsCount: 2,
      opportunityScore: 68,
      displayRoiPct: 6,
    });
    expect(r.discountVerified).toBe(false);
    expect(r.valuationMid).toBeNull();
    expect(r.opportunityScore).toBeLessThanOrEqual(84);
  });
});