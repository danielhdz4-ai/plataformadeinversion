import { describe, expect, it } from "vitest";
import { computeExplorarZoneInsights } from "./zone-insights";

describe("computeExplorarZoneInsights", () => {
  it("agrupa portales y calcula mediana", () => {
    const r = computeExplorarZoneInsights([
      { price: 100_000, sqm: 50, source: "kelify", roi: 6 },
      { price: 200_000, sqm: 100, source: "fotocasa", roi: null },
    ]);
    expect(r.total).toBe(2);
    expect(r.medianPrice).toBe(150_000);
    expect(r.withRoi).toBe(1);
    expect(r.portals[0]?.key).toBe("kelify");
  });
});