import { describe, expect, it } from "vitest";

/** Documenta el artefacto 7,8 %: precompute cap en rent-cap.mjs (0.0065/mes × 12). */
describe("rent yield cap", () => {
  it("ceiling rent yields ~7.8% gross on sale price", () => {
    for (const price of [100_000, 250_000, 500_000]) {
      const rent = Math.round(price * 0.0065);
      const roi = (rent * 12 * 100) / price;
      expect(roi).toBeCloseTo(7.8, 1);
    }
  });
});