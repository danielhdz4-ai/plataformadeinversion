import { describe, expect, it } from "vitest";
import { applyAnalysisToCard, type ListingAnalysisRow } from "@/lib/engine-v2/load-analysis-map";

describe("applyAnalysisToCard mantiene ROI bruto del feed", () => {
  it("no sustituye roi gross por roi_net_pct del análisis", () => {
    const card = {
      id: "a",
      price: 380_000,
      score: 78,
      discountPct: 12,
      valuationMid: 420_000,
      roi: 5.81,
      rentConfidence: "medium",
    };
    const analysis: ListingAnalysisRow = {
      listing_id: "a",
      score: 78,
      score_adjusted: 78,
      score_for_ranking: 78,
      discount_mid_pct: 12,
      discount_conservative_pct: 12,
      discount_verified: true,
      valuation_mid: 420_000,
      valuation_confidence: "B",
      data_confidence: "B",
      needs_review: false,
      rent_basis: null,
      rent_confidence: "medium",
      roi_net_pct: 3.91,
      engine_version: "v2-0.4.2",
    };
    const out = applyAnalysisToCard(card, analysis);
    expect(out.roi).toBe(5.81);
  });
});