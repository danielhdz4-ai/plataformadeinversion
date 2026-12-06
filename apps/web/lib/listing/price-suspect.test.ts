import { describe, expect, it } from "vitest";
import { qualifiesAsChollo } from "@/lib/chollos/chollos-qualify";
import { isPriceSuspect } from "./price-suspect";

describe("isPriceSuspect", () => {
  it("marca repetido redondo en portal", () => {
    expect(isPriceSuspect({ price: 15_000, sqm: 400, portalPriceRepeatCount: 8 })).toBe(true);
  });

  it("marca 15.000 € y 1 € por lista mínima", () => {
    expect(isPriceSuspect(15_000)).toBe(true);
    expect(isPriceSuspect(19_000)).toBe(true);
    expect(isPriceSuspect(20_000)).toBe(true);
    expect(isPriceSuspect(1)).toBe(true);
    expect(isPriceSuspect(15_001)).toBe(false);
  });
});

describe("chollos y precio placeholder", () => {
  it("excluye chollos con precio placeholder", () => {
    expect(qualifiesAsChollo({ price: 15_000, sqm: 73, roiGross: null })).toBe(false);
  });
});