import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { ACTIVE_ENGINE_VERSION } from "@/lib/engine-v2/constants";
import {
  applyCanonicalOpportunityToSummary,
  feedOpportunityTriple,
  listingRowHasPublishedV2Opportunity,
} from "@/lib/engine-v2/canonical-opportunity";
import type { ListingSummary } from "@/lib/listing/summary-types";
import { listingRowToFeedCard } from "@/lib/opportunities/listing-row-to-feed-card";
import { applyAnalysisToCard } from "@/lib/engine-v2/load-analysis-map";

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
    valuationMid: null,
    valuationLow: null,
    valuationHigh: null,
    discountPct: null,
    opportunityScore: 40,
    valuationConfidence: "low",
    scrapedAgeDays: 2,
  },
});

const madridRow = {
  id: "madrid-275",
  price: 275_000,
  sqm: 92,
  title: "Piso en Madrid",
  city: "Madrid",
  postal_code: "28001",
  property_kind: "flat",
  source_portal: "idealista",
  scraped_at: new Date().toISOString(),
  opportunity_score: 78,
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

function assertOpportunityParity(
  feed: { discountPct: number | null; discountVerified?: boolean; opportunityScore: number | null },
  ficha: { discountPct: number | null | undefined; discountVerified?: boolean; opportunityScore: number | null | undefined }
) {
  expect(ficha.discountPct).toBe(feed.discountPct);
  expect(Boolean(ficha.discountVerified)).toBe(Boolean(feed.discountVerified));
  expect(ficha.opportunityScore).toBe(feed.opportunityScore);
}

describe("tres rutas: feed GET, opportunities?summary=, POST listings/summary", () => {
  const saved = { ...process.env };

  beforeEach(() => {
    process.env.ENGINE_V2_ACTIVE = "0";
    process.env.VERCEL_ENV = "preview";
    process.env.NODE_ENV = "test";
  });

  afterEach(() => {
    process.env = { ...saved };
  });

  it("Madrid 275k con ENGINE_V2_ACTIVE=0 usa columnas publicadas (caso prod)", () => {
    expect(listingRowHasPublishedV2Opportunity(madridRow)).toBe(true);
    const { feedCard, summaryOpportunity } = feedOpportunityTriple(madridRow);
    const opportunitiesSummary = applyCanonicalOpportunityToSummary(
      summaryStub(275_000),
      madridRow
    );
    const listingsSummary = applyCanonicalOpportunityToSummary(
      summaryStub(275_000),
      madridRow
    );

    expect(feedCard?.discountPct).toBe(24.9);
    expect(feedCard?.discountVerified).toBe(true);
    expect(feedCard?.score).toBe(78);
    expect(summaryOpportunity).not.toBeNull();

    assertOpportunityParity(
      {
        discountPct: feedCard?.discountPct ?? null,
        discountVerified: feedCard?.discountVerified,
        opportunityScore: feedCard?.score ?? null,
      },
      opportunitiesSummary.opportunity
    );
    assertOpportunityParity(
      {
        discountPct: feedCard?.discountPct ?? null,
        discountVerified: feedCard?.discountVerified,
        opportunityScore: feedCard?.score ?? null,
      },
      listingsSummary.opportunity
    );
  });

  it("feed ROI bruto no baja a roi_net tras applyAnalysisToCard", () => {
    const card = listingRowToFeedCard(madridRow);
    expect(card.roi).not.toBeNull();
    const rentAnnual = (madridRow.listing_investment.rent_est ?? 0) * 12;
    const expectedGross = Math.round((rentAnnual / madridRow.price) * 1000) / 10;
    expect(card.roi).toBeCloseTo(expectedGross, 1);
    const analyzed = applyAnalysisToCard(card, {
      listing_id: madridRow.id,
      score: 78,
      score_adjusted: 78,
      score_for_ranking: 78,
      discount_mid_pct: 24.9,
      discount_conservative_pct: 24.9,
      discount_verified: true,
      valuation_mid: 366_000,
      valuation_confidence: "B",
      data_confidence: "B",
      needs_review: false,
      rent_basis: null,
      rent_confidence: "medium",
      roi_net_pct: 3.2,
      engine_version: ACTIVE_ENGINE_VERSION,
    });
    expect(analyzed.roi).toBe(card.roi);
  });

  it("50 ids: feed, opportunities summary y listings summary coinciden", () => {
    for (let i = 0; i < 50; i++) {
      const verified = i % 3 !== 0;
      const conf = i % 5 === 0 ? "A" : "B";
      const score = 40 + (i % 41);
      const disc = verified ? 5 + (i % 25) : null;
      const row = {
        ...madridRow,
        id: `id-${i}`,
        opportunity_score: score,
        opportunity_discount_pct: disc,
        opportunity_discount_verified: verified,
        opportunity_data_confidence: conf,
      };

      const { feedCard, summaryOpportunity } = feedOpportunityTriple(row);
      const oppSummary = applyCanonicalOpportunityToSummary(summaryStub(275_000), row);
      const listSummary = applyCanonicalOpportunityToSummary(summaryStub(275_000), row);

      const feed = {
        discountPct: feedCard?.discountPct ?? summaryOpportunity?.discountPct ?? null,
        discountVerified: feedCard?.discountVerified ?? summaryOpportunity?.discountVerified,
        opportunityScore: feedCard?.score ?? summaryOpportunity?.opportunityScore ?? null,
      };
      assertOpportunityParity(feed, oppSummary.opportunity);
      assertOpportunityParity(feed, listSummary.opportunity);
    }
  });
});