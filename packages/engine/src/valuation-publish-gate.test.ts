import { describe, expect, it } from "vitest";
import {
  isNonStandardValuationTypology,
  shouldPublishCpValuation,
  canUseValoradaEnHeadline,
} from "./valuation-publish-gate.js";

describe("valuation-publish-gate", () => {
  it("AS-363 Gijón rural: no publica valoración (tipología + 2 ops)", () => {
    expect(isNonStandardValuationTypology("AS-363, Rural", null)).toBe(true);
    const gate = shouldPublishCpValuation({
      sqm: 200,
      title: "AS-363, Rural",
      propertyKind: null,
      operationsCount: 2,
      esEstimado: true,
      comparablesCount: 0,
    });
    expect(gate.publish).toBe(false);
    expect(gate.reason).toBe("typology");
  });

  it("piso estándar con 20 ops publica", () => {
    expect(
      shouldPublishCpValuation({
        sqm: 85,
        title: "Piso en calle Mayor",
        propertyKind: "flat",
        operationsCount: 20,
        esEstimado: false,
        comparablesCount: 0,
      }).publish
    ).toBe(true);
  });

  it("sin ops ni comps no publica", () => {
    expect(
      shouldPublishCpValuation({
        sqm: 70,
        title: "Piso centro",
        operationsCount: 5,
        esEstimado: true,
        comparablesCount: 0,
      })
    ).toEqual({ publish: false, reason: "insufficient_sample" });
  });

  it("valorada en prohibida con confianza baja", () => {
    expect(canUseValoradaEnHeadline("low")).toBe(false);
    expect(canUseValoradaEnHeadline("medium")).toBe(true);
  });
});