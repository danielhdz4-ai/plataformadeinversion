import { describe, expect, it } from "vitest";
import { scoreListing } from "./score-listing.js";
import type { DealNumbersV2, ListingInput, RenovationEstimate, RentEstimate, ValuationResult } from "./types.js";

const listing: ListingInput = {
  id: "t",
  price: 200_000,
  sqmListing: 80,
  sqmCatastro: null,
  postalCode: "28001",
  ccaa: "Comunidad de Madrid",
  city: "Madrid",
  propertyKind: "piso",
  title: "Piso",
  yearBuilt: 1990,
  scrapedAt: new Date().toISOString(),
};

const renovation: RenovationEstimate = {
  renoLow: null,
  renoMid: 10_000,
  renoHigh: null,
  renoScope: null,
  renoBasis: "default",
  renoConfidence: "B",
  reason: null,
};

function score(
  valuation: Partial<ValuationResult>,
  rent: Partial<RentEstimate>,
  deal: Partial<DealNumbersV2>
) {
  return scoreListing({
    listing,
    valuation: {
      valMid: 260_000,
      valuationConfidence: "B",
      discountVerified: false,
      discountConservativePct: 30,
      discountMidPct: 30,
      ...valuation,
    } as ValuationResult,
    rent: {
      rentEstMonthly: 900,
      rentConfidence: "B",
      rentBasis: "comps",
      yieldImplausible: false,
      ...rent,
    } as RentEstimate,
    deal: { roiNetPct: null, ...deal } as DealNumbersV2,
    renovation,
    flags: [],
    dataConfidence: "B",
    ctx: {
      listingAgeDays: 5,
      notary: { priceM2: null, avgPrice: null, avgSurface: null, operationsCount: 40 },
    },
  });
}

describe("score G4 launch gate", () => {
  it("sin ROI defendible no supera 60", () => {
    const r = score(
      { discountVerified: true, discountConservativePct: 28 },
      { rentConfidence: "C", rentBasis: "heuristic" },
      { roiNetPct: null }
    );
    expect(r.scoreForRanking).toBeLessThanOrEqual(60);
  });

  it("descuento no verificado no dispara score elite", () => {
    const r = score(
      { discountVerified: false, discountConservativePct: 35, discountMidPct: 35 },
      { rentConfidence: "B", rentBasis: "comps" },
      { roiNetPct: 8 }
    );
    expect(r.scoreForRanking).toBeLessThan(85);
  });

  it("score ≥85 exige descuento verificado y ROI ≥5 con renta B+", () => {
    const good = score(
      { discountVerified: true, discountConservativePct: 22 },
      { rentConfidence: "B", rentBasis: "comps" },
      { roiNetPct: 6.2 }
    );
    if (good.scoreForRanking >= 85) {
      expect(good.needsReview).toBe(false);
    }

    const bad = score(
      { discountVerified: false, discountConservativePct: 30 },
      { rentConfidence: "B", rentBasis: "comps" },
      { roiNetPct: 9 }
    );
    expect(bad.scoreForRanking).toBeLessThanOrEqual(84);
  });
});