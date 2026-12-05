import { describe, expect, it } from "vitest";
import { isPriceSuspect } from "./price-suspect";
describe("isPriceSuspect", () => {
  it("marca repetido", () => {
    expect(isPriceSuspect({ price: 15000, sqm: 400, portalPriceRepeatCount: 8 })).toBe(true);
  });
});
