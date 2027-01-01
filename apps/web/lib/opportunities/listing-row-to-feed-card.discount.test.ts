import { describe, expect, it } from "vitest";
import { listingRowToFeedCard } from "@/lib/opportunities/listing-row-to-feed-card";

/** Caso audit d17794bf: columna legacy 37 % pero la valoración publicada implica ~36,5 %. */
describe("listingRowToFeedCard descuento público", () => {
  it("prioriza descuento implícito frente a valuationMid cuando difiere del guardado", () => {
    const card = listingRowToFeedCard({
      id: "d17794bf-b6d4-47ab-b063-c17e7c49da53",
      price: 422_000,
      opportunity_discount_pct: 29.5,
      opportunity_valuation_mid: 664_614,
      opportunity_score: 80,
      opportunity_engine_version: "v2-shadow-0.4.2",
      opportunity_discount_verified: true,
      opportunity_data_confidence: "A",
    });
    expect(card.discountPct).toBe(36.5);
    expect(card.valuationMid).toBe(664_614);
  });
});