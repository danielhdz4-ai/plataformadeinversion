import { describe, expect, it } from "vitest";
import { resolveListingOpportunityForUi } from "@/lib/listing/resolve-listing-opportunity-ui";
import type { ListingSummary } from "@/lib/listing/summary-types";

const summaryV2 = (): ListingSummary => ({
  listingId: "x",
  postalCode: "28001",
  pricePerSqm: 3000,
  roi: {
    rentEstMonthly: 1200,
    purchasePrice: 275_000,
    purchaseTaxPct: 10,
    purchaseTaxAmount: 27_500,
    totalCashInvested: 302_500,
    grossRoiPct: 5.7,
    rentConfidence: "medium",
    comparablesCount: 4,
  },
  comparables: [],
  notary: null,
  neighborhood: { listingPriceM2: null, cpAvgPriceM2: null, vsCpPct: null },
  officialMarket: [],
  serpavi: null,
  priceEvolution: { saleM2: [], rentM2: [], saleChangePct: 0, rentChangePct: 0 },
  demographics: { note: "" },
  localDevelopments: [],
  nearbyPlaces: { note: "" },
  opportunity: {
    sellerKind: "private",
    valuationMid: 366_000,
    valuationLow: null,
    valuationHigh: null,
    discountPct: 24.9,
    opportunityScore: 78,
    valuationConfidence: "medium",
    scrapedAgeDays: 2,
    engineV2: true,
    discountVerified: true,
    dataConfidence: "B",
  },
});

describe("resolveListingOpportunityForUi", () => {
  it("prioriza resumen v2 canónico sobre feed desalineado", () => {
    const opp = resolveListingOpportunityForUi({
      price: 275_000,
      displayRoi: 5.7,
      summary: summaryV2(),
      feed: {
        feedOpportunityScore: 73,
        feedDiscountPct: null,
        feedEngineV2: true,
        feedDiscountVerified: false,
      },
    });
    expect(opp.discountPct).toBe(24.9);
    expect(opp.discountVerified).toBe(true);
    expect(opp.opportunityScore).toBe(78);
  });

  it("usa feed mientras no hay resumen v2", () => {
    const opp = resolveListingOpportunityForUi({
      price: 275_000,
      displayRoi: 5.7,
      summary: null,
      feed: {
        feedOpportunityScore: 78,
        feedDiscountPct: 24.9,
        feedEngineV2: true,
        feedDiscountVerified: true,
        feedDataConfidence: "B",
      },
    });
    expect(opp.discountPct).toBe(24.9);
    expect(opp.discountVerified).toBe(true);
    expect(opp.opportunityScore).toBe(78);
  });

  it("50 variantes: feed y resumen v2 coinciden cuando ambos están alineados", () => {
    for (let i = 0; i < 50; i++) {
      const score = 40 + (i % 41);
      const disc = i % 3 === 0 ? null : 8 + (i % 20);
      const verified = disc != null;
      const summary = summaryV2();
      summary.opportunity.opportunityScore = score;
      summary.opportunity.discountPct = disc;
      summary.opportunity.discountVerified = verified;

      const opp = resolveListingOpportunityForUi({
        price: 275_000,
        displayRoi: 5.7,
        summary,
        feed: {
          feedOpportunityScore: score,
          feedDiscountPct: disc,
          feedEngineV2: true,
          feedDiscountVerified: verified,
          feedDataConfidence: "B",
        },
      });
      expect(opp.opportunityScore).toBe(score);
      expect(opp.discountPct).toBe(disc);
      expect(opp.discountVerified).toBe(verified);
    }
  });
});