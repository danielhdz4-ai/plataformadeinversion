import { describe, expect, it } from "vitest";
import { passesEngineV2ShowcaseGate } from "./showcase-gate";

describe("passesEngineV2ShowcaseGate", () => {
  it("rechaza needs_review y confianza C", () => {
    expect(passesEngineV2ShowcaseGate({ needsReview: true, dataConfidence: "A" })).toBe(false);
    expect(passesEngineV2ShowcaseGate({ dataConfidence: "C" })).toBe(false);
    expect(passesEngineV2ShowcaseGate({ dataConfidence: "low" })).toBe(false);
  });

  it("rechaza descuento >30 % sin verificar", () => {
    expect(
      passesEngineV2ShowcaseGate({
        dataConfidence: "B",
        discountPct: 37,
        discountVerified: false,
      })
    ).toBe(false);
  });

  it("acepta descuento verificado confianza B", () => {
    expect(
      passesEngineV2ShowcaseGate({
        dataConfidence: "B",
        discountPct: 18,
        discountVerified: true,
      })
    ).toBe(true);
  });
});