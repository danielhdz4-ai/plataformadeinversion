import { describe, expect, it } from "vitest";
import { HEURISTIC_GROSS_ROI_PCT } from "@/lib/listing/display-roi";
import { scanRankRoiForListing } from "@/lib/scan/resolve-scan-roi";

describe("scanRankRoiForListing", () => {
  it("oculta techo heurístico 7,8 % con confianza low", () => {
    const r = scanRankRoiForListing("buy_to_rent", 150_000, 2, {
      rent_est: 975,
      roi_gross: HEURISTIC_GROSS_ROI_PCT,
      rent_confidence: "low",
      comparables_count: 0,
    });
    expect(r.roiGross).toBeNull();
  });

  it("modo buy sin ROI", () => {
    const r = scanRankRoiForListing("buy", 200_000, 3, undefined);
    expect(r.roiGross).toBeNull();
  });

  it("usa SERPAVI si renta tocó techo heurístico", () => {
    const r = scanRankRoiForListing(
      "buy_to_rent",
      200_000,
      2,
      {
        rent_est: 1300,
        roi_gross: HEURISTIC_GROSS_ROI_PCT,
        rent_confidence: "high",
        comparables_count: 12,
      },
      undefined,
      {
        sqm: 80,
        serpavi: {
          municipalityIneCode: "28079",
          municipalityName: "Madrid",
          period: "2023",
          rentMonthlyMedianEur: 900,
          rentM2Month: 12.5,
          rentM2P25: null,
          rentM2P75: null,
          surfaceMedianM2: 75,
          contractsMedian: null,
        },
      }
    );
    expect(r.rentBasis).toBe("serpavi");
    expect(r.rentConfidence).toBe("medium");
    expect(r.roiGross).not.toBeNull();
    expect(r.roiGross).toBeLessThan(HEURISTIC_GROSS_ROI_PCT);
  });
});