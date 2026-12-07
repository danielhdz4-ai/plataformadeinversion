import { describe, expect, it } from "vitest";
import { ACTIVE_ENGINE_VERSION } from "@/lib/engine-v2/constants";
import {
  applyCanonicalOpportunityToSummary,
  feedOpportunityTriple,
} from "@/lib/engine-v2/canonical-opportunity";
import { listingRowToFeedCard } from "@/lib/opportunities/listing-row-to-feed-card";
import { buildListingSummary } from "@/lib/listing/build-summary";
import { resolveListingOpportunityForUi } from "@/lib/listing/resolve-listing-opportunity-ui";
import { scanRankRoiForListing } from "@/lib/scan/resolve-scan-roi";
function makeRow(i: number) {
  const price = 120_000 + i * 3_500;
  const rent = 650 + (i % 7) * 40;
  const roi = Math.round(((rent * 12) / price) * 1000) / 10;
  return {
    id: `parity-${i}`,
    price,
    sqm: 70 + (i % 20),
    title: `Piso calle Mayor ${i}, Madrid`,
    city: "Madrid",
    postal_code: "28001",
    property_kind: "flat",
    source_portal: "idealista",
    scraped_at: new Date().toISOString(),
    opportunity_score: 40 + (i % 50),
    opportunity_discount_pct: 8 + (i % 15),
    opportunity_valuation_mid: price * 1.12,
    opportunity_engine_version: ACTIVE_ENGINE_VERSION,
    opportunity_discount_verified: true,
    opportunity_needs_review: false,
    opportunity_data_confidence: "B",
    listing_investment: {
      rent_est: rent,
      roi_gross: roi,
      rent_confidence: "medium",
      comparables_count: 6,
    },
  };
}

describe("100 ids × superficies: feed, ficha, modal, comparador, escáner", () => {
  it("ROI/score/descuento idénticos (tolerancia 0)", () => {
    for (let i = 0; i < 100; i++) {
      const row = makeRow(i);
      const feedCard = listingRowToFeedCard(row);
      const { feedCard: triple, summaryOpportunity } = feedOpportunityTriple(row);
      const ficha = applyCanonicalOpportunityToSummary(
        buildListingSummary(row, [], null, []),
        row
      );
      const modal = resolveListingOpportunityForUi({
        price: row.price,
        sqm: row.sqm,
        title: row.title,
        displayRoi: feedCard.roi ?? null,
        summary: ficha,
        feed: {
          feedOpportunityScore: feedCard.score,
          feedDiscountPct: feedCard.discountPct,
          feedEngineV2: true,
          feedDiscountVerified: feedCard.discountVerified,
        },
      });
      const scan = scanRankRoiForListing("buy_to_rent", row.price, 3, row.listing_investment);

      const feedRoi = triple?.roi ?? feedCard.roi;
      expect(feedRoi).toBe(feedCard.roi);
      expect(ficha.roi.grossRoiPct).toBe(feedCard.roi);
      expect(scan.roiGross).toBe(feedCard.roi);

      expect(ficha.opportunity.opportunityScore).toBe(feedCard.score);
      expect(modal.opportunityScore).toBe(feedCard.score);
      expect(summaryOpportunity?.opportunityScore).toBe(feedCard.score);

      expect(summaryOpportunity?.discountPct).toBe(feedCard.discountPct);
      if (feedCard.discountVerified) {
        expect(ficha.opportunity.discountPct).toBe(feedCard.discountPct);
        expect(Boolean(ficha.opportunity.discountVerified)).toBe(true);
      }
    }
  });
});