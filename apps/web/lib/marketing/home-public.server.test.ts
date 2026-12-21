import { describe, expect, it } from "vitest";
import { mapCatalogStatsRpc } from "@/lib/catalog/canonical-stats";

describe("resolveMarketingCatalogStats input shape", () => {
  it("fetchCatalogStatsReliable ya devuelve camelCase (no remapear)", () => {
    const rpcRow = mapCatalogStatsRpc({
      sale_active_total: 79_384,
      with_analysis: 68_000,
      verified_discount: 676,
      new_7d: 1200,
      opportunities_qualified: 3985,
      municipalities: 420,
    });
    const wronglyRemapped = mapCatalogStatsRpc(rpcRow as unknown as Record<string, unknown>);
    expect(wronglyRemapped.withAnalysis).toBe(0);
    expect(wronglyRemapped.saleActiveTotal).toBe(0);
    expect(rpcRow.withAnalysis).toBe(68_000);
  });
});