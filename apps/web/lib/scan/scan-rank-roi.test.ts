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
});