import { describe, expect, it } from "vitest";
import { resolveOpportunityMetricsForUi } from "@/lib/listing/resolve-opportunity-metrics";
import { scoreBreakdownFromMetrics } from "@/lib/listing/opportunity-score-breakdown";
import { listingRowToFeedCard } from "@/lib/opportunities/listing-row-to-feed-card";
import { displayDiscountFromValuationMid } from "@/lib/listing/showcase-surface-policy";

const LISTING_ID = "d17794bf-b6d4-47ab-b063-c17e7c49da53";
const PRICE = 422_000;
const VALUATION_MID = 664_614;
const STORED_DISCOUNT = 29.5;
const IMPLIED_DISCOUNT = 36.5;

/** Producción 2027-01-01: tarjeta −37 % vs ficha −30 % con mismos precio/valoración. */
describe("paridad descuento tarjeta / ficha / score", () => {
  const row = {
    id: LISTING_ID,
    price: PRICE,
    opportunity_discount_pct: STORED_DISCOUNT,
    opportunity_valuation_mid: VALUATION_MID,
    opportunity_score: 80,
    opportunity_engine_version: "v2-shadow-0.4.2",
    opportunity_discount_verified: true,
    opportunity_data_confidence: "A",
  };

  it("fórmula canónica frente al valor almacenado conservador", () => {
    expect(displayDiscountFromValuationMid(PRICE, VALUATION_MID, STORED_DISCOUNT)).toBe(
      IMPLIED_DISCOUNT
    );
  });

  it("tarjeta feed usa el descuento implícito", () => {
    const card = listingRowToFeedCard(row);
    expect(card.discountPct).toBe(IMPLIED_DISCOUNT);
  });

  it("ficha (motor v2 en summary) no conserva el % almacenado", () => {
    const metrics = resolveOpportunityMetricsForUi(
      {
        price: PRICE,
        roi: 5,
        opportunity_discount_pct: STORED_DISCOUNT,
        opportunity_valuation_mid: VALUATION_MID,
        opportunity_score: 80,
        opportunity_engine_version: "v2-shadow-0.4.2",
        opportunity_discount_verified: true,
        opportunity_data_confidence: "A",
      },
      {
        opportunity: {
          engineV2: true,
          discountPct: STORED_DISCOUNT,
          valuationMid: VALUATION_MID,
          opportunityScore: 80,
          sellerKind: "unknown",
          valuationLow: null,
          valuationHigh: null,
          valuationConfidence: "high",
          scrapedAgeDays: 10,
          priceDropPct: null,
          discountVerified: true,
          needsReview: false,
          dataConfidence: "A",
        },
        roi: { grossRoiPct: 5, rentConfidence: "medium" },
      } as Parameters<typeof resolveOpportunityMetricsForUi>[1]
    );
    expect(metrics.discountPct).toBe(IMPLIED_DISCOUNT);
  });

  it("desglose del score usa el mismo descuento", () => {
    const metrics = resolveOpportunityMetricsForUi(
      {
        price: PRICE,
        roi: 5,
        opportunity_discount_pct: STORED_DISCOUNT,
        opportunity_valuation_mid: VALUATION_MID,
        opportunity_score: 80,
        opportunity_engine_version: "v2-shadow-0.4.2",
        opportunity_discount_verified: true,
        opportunity_data_confidence: "A",
      },
      null
    );
    const breakdown = scoreBreakdownFromMetrics(metrics, { roiPct: 5 });
    const discountLine = breakdown?.parts.find((p) => p.label.startsWith("Descuento"));
    expect(discountLine?.label).toBe("Descuento 37 %");
  });
});