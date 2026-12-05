import { describe, expect, it } from "vitest";
import { qualifiesAsChollo, scoreCholloRow } from "./chollos-qualify";

describe("qualifiesAsChollo", () => {
  it("acepta piso barato con m² razonable", () => {
    expect(qualifiesAsChollo({ price: 65_000, sqm: 70, roiGross: 6.2 })).toBe(true);
  });

  it("rechaza precio alto o €/m² excesivo", () => {
    expect(qualifiesAsChollo({ price: 220_000, sqm: 80, roiGross: 5 })).toBe(false);
    expect(qualifiesAsChollo({ price: 90_000, sqm: 25, roiGross: 7 })).toBe(false);
  });

  it("rechaza placeholders 15k/19k/20k y sin m²", () => {
    expect(qualifiesAsChollo({ price: 15_000, sqm: 70, roiGross: 8 })).toBe(false);
    expect(qualifiesAsChollo({ price: 65_000, sqm: null, roiGross: 8 })).toBe(false);
  });
});

describe("scoreCholloRow", () => {
  it("prioriza alquiler con ROI", () => {
    const a = scoreCholloRow({ price: 55_000, sqm: 60, roiGross: 8.5 }, "rent");
    const b = scoreCholloRow({ price: 55_000, sqm: 60, roiGross: 4 }, "rent");
    expect(a).toBeGreaterThan(b);
  });

  it("acota score a 0–100", () => {
    const s = scoreCholloRow(
      { price: 40_000, sqm: 45, roiGross: 12, discountPct: 25, scrapedAt: new Date().toISOString() },
      "any"
    );
    expect(s).toBeLessThanOrEqual(100);
    expect(s).toBeGreaterThanOrEqual(0);
  });
});