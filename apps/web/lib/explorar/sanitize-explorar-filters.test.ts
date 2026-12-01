import { describe, expect, it } from "vitest";
import { sanitizeExplorarFilters } from "./sanitize-explorar-filters";

describe("sanitizeExplorarFilters", () => {
  it("quita filtros de oportunidad heredados", () => {
    const out = sanitizeExplorarFilters({
      minDiscountPct: 12,
      minOpportunityScore: 40,
      maxScrapedAgeDays: 7,
      sellerKinds: ["bank"],
      minRoiGross: 6,
    });
    expect(out.minDiscountPct).toBe(0);
    expect(out.minOpportunityScore).toBe(0);
    expect(out.maxScrapedAgeDays).toBeNull();
    expect(out.sellerKinds).toBeUndefined();
    expect(out.minRoiGross).toBe(6);
  });
});