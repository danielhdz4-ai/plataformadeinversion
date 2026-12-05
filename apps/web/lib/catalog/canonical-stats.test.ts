import { describe, expect, it } from "vitest";
import { catalogStatsParity, mapCatalogStatsRpc, primaryCatalogCount } from "./canonical-stats";

describe("canonical catalog_stats", () => {
  it("mapea RPC snake_case", () => {
    const stats = mapCatalogStatsRpc({
      sale_active_total: 100,
      with_analysis: 80,
      verified_discount: 10,
      new_7d: 5,
      opportunities_qualified: 60,
      municipalities: 30,
    });
    expect(stats.withAnalysis).toBe(80);
    expect(stats.opportunitiesQualified).toBe(60);
    expect(primaryCatalogCount(stats)).toBe(80);
  });

  it("detecta desalineación G1", () => {
    const a = mapCatalogStatsRpc({ with_analysis: 100, sale_active_total: 120 });
    const b = mapCatalogStatsRpc({ with_analysis: 99, sale_active_total: 120 });
    expect(catalogStatsParity(a, b)).toContain("withAnalysis: 100 ≠ 99");
  });
});