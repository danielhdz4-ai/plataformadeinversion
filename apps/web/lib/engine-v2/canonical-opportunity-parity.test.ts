import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { ACTIVE_ENGINE_VERSION } from "@/lib/engine-v2/constants";
import {
  applyCanonicalOpportunityToSummary,
  canonicalFeedCard,
  opportunityMetricsFromCanonicalCard,
} from "@/lib/engine-v2/canonical-opportunity";
import type { ListingSummary } from "@/lib/listing/summary-types";

const summaryStub = (price: number): ListingSummary => ({
  listingId: "x",
  postalCode: "28001",
  pricePerSqm: 3000,
  sqm: 90,
  roi: {
    rentEstMonthly: 1200,
    purchasePrice: price,
    purchaseTaxPct: 10,
    purchaseTaxAmount: price * 0.1,
    totalCashInvested: price * 1.1,
    grossRoiPct: 6.5,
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
    valuationMid: 340_000,
    valuationLow: null,
    valuationHigh: null,
    discountPct: 5,
    opportunityScore: 40,
    valuationConfidence: "low",
    scrapedAgeDays: 2,
  },
});

describe("canonical opportunity feed ↔ ficha", () => {
  const saved = { ...process.env };

  beforeEach(() => {
    process.env.ENGINE_V2_ACTIVE = "1";
  });

  afterEach(() => {
    process.env = { ...saved };
  });

  const row = {
    id: "madrid-1",
    price: 275_000,
    sqm: 92,
    title: "Piso en Madrid",
    city: "Madrid",
    postal_code: "28001",
    property_kind: "flat",
    source_portal: "idealista",
    scraped_at: new Date().toISOString(),
    opportunity_score: 73,
    opportunity_discount_pct: 24.9,
    opportunity_valuation_mid: 366_000,
    opportunity_engine_version: ACTIVE_ENGINE_VERSION,
    opportunity_discount_verified: true,
    opportunity_needs_review: false,
    opportunity_data_confidence: "B",
    listing_investment: {
      rent_est: 1300,
      roi_gross: 5.7,
      rent_confidence: "medium",
      comparables_count: 5,
    },
  };

  it("ficha alineada con tarjeta del feed (verificado)", () => {
    const card = canonicalFeedCard(row);
    const feedOpp = opportunityMetricsFromCanonicalCard(card, {
      title: row.title,
      sqm: 92,
      roi: 5.7,
      scrapedAt: row.scraped_at,
    });
    const ficha = applyCanonicalOpportunityToSummary(summaryStub(275_000), row);

    expect(card?.discountVerified).toBe(true);
    expect(card?.discountPct).toBe(24.9);
    expect(card?.score).toBe(73);
    expect(feedOpp?.discountVerified).toBe(true);
    expect(feedOpp?.discountPct).toBe(24.9);
    expect(feedOpp?.opportunityScore).toBe(73);
    expect(ficha.opportunity.discountVerified).toBe(feedOpp?.discountVerified);
    expect(ficha.opportunity.discountPct).toBe(feedOpp?.discountPct);
    expect(ficha.opportunity.opportunityScore).toBe(feedOpp?.opportunityScore);
    expect(ficha.investmentPerspective?.globalScore).toBe(73);
  });

  it("50 ids: feed y ficha coinciden en score y descuento", () => {
    for (let i = 0; i < 50; i++) {
      const verified = i % 3 !== 0;
      const conf = i % 5 === 0 ? "A" : "B";
      const sample = {
        ...row,
        id: `id-${i}`,
        opportunity_score: 40 + (i % 41),
        opportunity_discount_pct: verified ? 8 + (i % 22) : 12,
        opportunity_discount_verified: verified,
        opportunity_data_confidence: conf,
      };
      const card = canonicalFeedCard(sample);
      const feedOpp = opportunityMetricsFromCanonicalCard(card, { title: sample.title, sqm: 92 });
      const ficha = applyCanonicalOpportunityToSummary(summaryStub(275_000), sample);
      expect(ficha.opportunity.opportunityScore).toBe(feedOpp?.opportunityScore);
      expect(ficha.opportunity.discountPct).toBe(feedOpp?.discountPct);
      expect(ficha.opportunity.discountVerified).toBe(feedOpp?.discountVerified);
    }
  });

  it("ENGINE_V2_ACTIVE=0: columnas 0.4.2 publicadas alinean feed y ficha", () => {
    process.env.ENGINE_V2_ACTIVE = "0";
    process.env.VERCEL_ENV = "preview";
    process.env.NODE_ENV = "test";
    const published = { ...row, opportunity_score: 78 };
    const ficha = applyCanonicalOpportunityToSummary(summaryStub(275_000), published);
    const card = canonicalFeedCard(published);
    expect(card?.discountPct).toBe(24.9);
    expect(ficha.opportunity.discountPct).toBe(24.9);
    expect(ficha.opportunity.discountVerified).toBe(true);
    expect(ficha.opportunity.opportunityScore).toBe(78);
    expect(ficha.opportunity.opportunityScore).toBe(card?.score);
  });

  it("sin verificado en feed no muestra descuento en ficha", () => {
    const unverified = {
      ...row,
      opportunity_discount_verified: false,
      opportunity_score: 62,
    };
    const card = canonicalFeedCard(unverified);
    expect(card?.discountPct).toBeNull();
    const ficha = applyCanonicalOpportunityToSummary(summaryStub(275_000), unverified);
    expect(ficha.opportunity.discountPct).toBeNull();
    expect(ficha.opportunity.opportunityScore).toBe(62);
  });
});