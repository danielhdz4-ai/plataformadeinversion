import { describe, expect, it } from "vitest";
import { isPriceSuspect } from "./price-suspect";
import { qualifiesAsChollo } from "@/lib/chollos/chollos-qualify";

describe("price-suspect G7b", () => {
  it("marca 15.000 € y 1 €", () => {
    expect(isPriceSuspect(15_000)).toBe(true);
    expect(isPriceSuspect(1)).toBe(true);
    expect(isPriceSuspect(15_001)).toBe(false);
  });

  it("excluye chollos con precio placeholder", () => {
    expect(
      qualifiesAsChollo({ price: 15_000, sqm: 73, roiGross: null })
    ).toBe(false);
  });
});