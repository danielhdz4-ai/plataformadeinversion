import { describe, expect, it } from "vitest";
import { analyzeListing } from "./analyze.js";

describe("score F4", () => {
  it("anuncio reservado no puntúa alto", () => {
    const a = analyzeListing(
      {
        id: "1",
        price: 120_000,
        sqmListing: 80,
        sqmCatastro: null,
        postalCode: "28001",
        ccaa: "Comunidad de Madrid",
        city: "Madrid",
        propertyKind: "piso",
        title: "Piso reservado",
        yearBuilt: 1990,
        scrapedAt: new Date().toISOString(),
      },
      { itpPct: 10, cpSaleM2: 2500 }
    );
    expect(a.score.needsReview).toBe(true);
    expect(a.score.scoreForRanking).toBeLessThan(60);
  });
});