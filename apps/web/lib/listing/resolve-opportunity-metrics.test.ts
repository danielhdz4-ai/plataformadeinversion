import { describe, expect, it } from "vitest";
import {
  capOpportunityScoreForDisplay,
  hasPersistedOpportunityMetrics,
  resolveOpportunityMetricsForUi,
} from "./resolve-opportunity-metrics";

describe("resolveOpportunityMetricsForUi", () => {
  it("usa score persistido aunque el live sería distinto", () => {
    const m = resolveOpportunityMetricsForUi(
      {
        id: "a",
        price: 120_000,
        opportunity_score: 72,
        opportunity_discount_pct: 18,
        opportunity_valuation_mid: 150_000,
        opportunity_computed_at: "2026-12-01T00:00:00Z",
        sourcePortal: "kelify",
      },
      null,
      { displayRoi: null }
    );
    expect(m.opportunityScore).toBe(72);
    expect(m.discountPct).toBe(18);
  });

  it("oculta score ≥85 sin ROI defendible", () => {
    expect(capOpportunityScoreForDisplay(87, null)).toBeNull();
    expect(capOpportunityScoreForDisplay(87, 6.2)).toBe(87);
  });

  it("detecta persistencia por computed_at", () => {
    expect(hasPersistedOpportunityMetrics({ opportunity_computed_at: "x" })).toBe(true);
    expect(hasPersistedOpportunityMetrics({})).toBe(false);
  });
});