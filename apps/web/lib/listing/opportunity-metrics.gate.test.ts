import { describe, expect, it } from "vitest";
import { resolveValuation } from "./opportunity-metrics";
import type { ListingSummary } from "./summary-types";

describe("resolveValuation publish gate", () => {
  it("AS-363 rural 200 m²: sin valoración", () => {
    const summary = {
      neighborhood: { cpAvgPriceM2: 1393 },
      notary: {
        priceM2: 1393,
        avgPrice: 338_000,
        avgSurface: 243,
        operationsCount: 2,
        esEstimado: true,
      },
      comparables: [],
    } as unknown as ListingSummary;
    const v = resolveValuation({
      price: 175_000,
      sqm: 200,
      summary,
      title: "AS-363, Rural",
    });
    expect(v.valuationMid).toBeNull();
    expect(v.discountPct).toBeNull();
  });
});