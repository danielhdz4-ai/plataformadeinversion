import { describe, expect, it } from "vitest";
import { isPriceImplausible, isRankable } from "./is-rankable.js";

describe("isRankable golden exclusions (Madrid buy brief)", () => {
  const madrid = { isCapitalOrLargeCity: true as const, cpMedianPricePerSqm: 3_500 };

  it("excluye 46.476 € / 64 m² (muy por debajo de mediana CP)", () => {
    const r = isRankable({ price: 46_476, sqm: 64, geocode_quality: 4 }, madrid);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.reason).toBe("price");
  });

  it("excluye 60.000 € / 100 m² (600 €/m² vs mediana)", () => {
    const r = isRankable({ price: 60_000, sqm: 100, geocode_quality: 4 }, madrid);
    expect(r.ok).toBe(false);
  });

  it("excluye 40.000 € / 69 m² (~580 €/m²)", () => {
    const r = isRankable({ price: 40_000, sqm: 69, geocode_quality: 4 }, madrid);
    expect(r.ok).toBe(false);
  });

  it("excluye sin m²", () => {
    expect(isRankable({ price: 120_000, sqm: null, geocode_quality: 4 }, madrid).ok).toBe(false);
  });

  it("respeta mediana CP (<30 %)", () => {
    expect(
      isPriceImplausible(50_000, 100, { cpMedianPricePerSqm: 2_000, isCapitalOrLargeCity: false })
    ).toBe(true);
    expect(
      isPriceImplausible(150_000, 100, { cpMedianPricePerSqm: 2_000, isCapitalOrLargeCity: false })
    ).toBe(false);
  });
});