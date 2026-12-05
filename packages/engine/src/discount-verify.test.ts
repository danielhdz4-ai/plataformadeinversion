import { describe, expect, it } from "vitest";
import { canVerifyDiscount } from "./discount-verify.js";

describe("canVerifyDiscount G2", () => {
  it("AS-363 rural 200 m²: nunca verificado", () => {
    expect(
      canVerifyDiscount({
        sqm: 200,
        title: "AS-363, Rural",
        propertyKind: null,
        operationsCount: 2,
        esEstimado: true,
        comparablesCount: 0,
        price: 189_000,
        valuationMid: 487_189,
        valuationConfidence: "B",
        dataConfidence: "C",
        discountConservativePct: 61,
        needsReview: true,
      })
    ).toBe(false);
  });

  it("piso con 20 ops y descuento 22 % puede verificarse", () => {
    expect(
      canVerifyDiscount({
        sqm: 80,
        title: "Piso centro",
        propertyKind: "flat",
        operationsCount: 20,
        esEstimado: false,
        comparablesCount: 0,
        price: 200_000,
        valuationMid: 260_000,
        valuationConfidence: "B",
        dataConfidence: "B",
        discountConservativePct: 22,
        needsReview: false,
      })
    ).toBe(true);
  });
});