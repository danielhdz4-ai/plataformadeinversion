import { describe, expect, it } from "vitest";
import { analyzeListing } from "./analyze.js";
import type { AnalysisContext, ListingInput } from "./types.js";

/** Fixtures sintéticos basados en auditoría 2-dic-2026 (E1–E10). */
const baseCtx: AnalysisContext = { itpPct: 8 };

describe("golden audit — ENGINE v2 sombra", () => {
  it("Gijón Fray Ceferino: sin comps → score no satura en 100", () => {
    const listing: ListingInput = {
      id: "b54f1218-26d7-4831-9ba4-2001534c1962",
      price: 90_000,
      sqmListing: 53,
      sqmCatastro: 433,
      postalCode: "33208",
      ccaa: "Principado de Asturias",
      city: "Gijón",
      propertyKind: "piso",
      title: "Fray Ceferino",
      yearBuilt: null,
      scrapedAt: new Date().toISOString(),
    };
    const a = analyzeListing(listing, baseCtx);
    expect(a.sqmMismatchPct).not.toBeNull();
    expect(a.score.flags).toContain("sqm_mismatch");
    expect(a.score.score).toBeLessThan(80);
    expect(a.score.needsReview).toBe(true);
  });

  it("sin techo 0,0065: renta heuristic no publica ROI destacado", () => {
    const listing: ListingInput = {
      id: "x",
      price: 300_000,
      sqmListing: 90,
      sqmCatastro: null,
      postalCode: "28001",
      ccaa: "Comunidad de Madrid",
      city: "Madrid",
      propertyKind: "piso",
      title: "Piso",
      yearBuilt: 1995,
      scrapedAt: new Date().toISOString(),
    };
    const a = analyzeListing(listing, { ...baseCtx, cpSaleM2: 4000 });
    expect(a.rent.rentBasis).not.toBe("heuristic");
    if (a.deal.roiGrossPct != null) {
      expect(Math.abs(a.deal.roiGrossPct - 7.8)).toBeGreaterThan(0.2);
    }
  });

  it("chalet 411 m²: reforma no es 130×m² lineal puro (E6)", () => {
    const listing: ListingInput = {
      id: "chalet-albacete",
      price: 475_000,
      sqmListing: 411,
      sqmCatastro: 400,
      postalCode: "02001",
      ccaa: "Castilla-La Mancha",
      city: "Albacete",
      propertyKind: "casa",
      title: "Chalet a reformar",
      yearBuilt: 1975,
      scrapedAt: new Date().toISOString(),
    };
    const a = analyzeListing(listing, baseCtx);
    expect(a.renovation.renoMid).not.toBe(411 * 130);
    expect(a.renovation.renoLow).not.toBe(a.renovation.renoHigh);
    if (a.renovation.renoMid != null) {
      expect(a.renovation.renoMid).toBeGreaterThan(18_000);
      expect(a.renovation.renoMid).toBeLessThan(500_000);
    }
  });

  it("descuento >30 % conf C no queda verificado", () => {
    const listing: ListingInput = {
      id: "madrid-usera",
      price: 200_000,
      sqmListing: 163,
      sqmCatastro: 163,
      postalCode: "28026",
      ccaa: "Comunidad de Madrid",
      city: "Madrid",
      propertyKind: "piso",
      title: "Usera",
      yearBuilt: 1960,
      scrapedAt: new Date().toISOString(),
    };
    const a = analyzeListing(listing, {
      ...baseCtx,
      cpSaleM2: 3200,
    });
    expect(a.valuation.discountVerified).toBe(false);
  });
});