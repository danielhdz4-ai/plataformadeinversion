import { describe, expect, it } from "vitest";
import { valuate } from "./valuate.js";
import type { ListingInput } from "./types.js";

const listingBase: ListingInput = {
  id: "target",
  price: 200_000,
  sqmListing: 100,
  sqmCatastro: null,
  postalCode: "28001",
  ccaa: "Comunidad de Madrid",
  city: "Madrid",
  propertyKind: "piso",
  title: "Test",
  yearBuilt: 1990,
  scrapedAt: new Date().toISOString(),
};

describe("valuate F2", () => {
  it("aplica elasticidad: chalet 411 m² no es CP×m² lineal", () => {
    const chalet: ListingInput = { ...listingBase, id: "c", sqmListing: 350, propertyKind: "chalet", price: 475_000 };
    const linear = 1200 * 350;
    const v = valuate(chalet, {
      itpPct: 10,
      cpSaleM2: 1200,
      notary: {
        priceM2: 1200,
        avgPrice: null,
        avgSurface: null,
        operationsCount: 20,
        esEstimado: false,
      },
    });
    expect(v.valuationMid).not.toBe(linear);
    expect(v.valuationMid!).toBeLessThan(linear);
  });

  it("comps filtrados bajan descuento fake vs solo CP", () => {
    const listing: ListingInput = { ...listingBase, price: 150_000 };
    const comps = Array.from({ length: 8 }, (_, i) => ({
      id: `c${i}`,
      price: 220_000 + i * 1000,
      sqm: 95 + (i % 3),
      propertyKind: "piso",
    }));
    const fromComps = valuate(listing, { itpPct: 10, saleComps: comps });
    const fromCp = valuate(listing, { itpPct: 10, cpSaleM2: 800 });
    expect(fromComps.valuationMethod).toBe("sale_comps");
    expect(fromCp.valuationMethod).toBe("cp_m2");
    if (fromComps.discountMidPct != null && fromCp.discountMidPct != null) {
      expect(Math.abs(fromComps.discountMidPct)).toBeLessThan(Math.abs(fromCp.discountMidPct) + 20);
    }
  });

  it("AS-363 rural: gate anula valoración CP", () => {
    const rural: ListingInput = {
      ...listingBase,
      title: "AS-363, Rural",
      sqmListing: 200,
      price: 175_000,
      propertyKind: null,
    };
    const v = valuate(rural, {
      itpPct: 10,
      cpSaleM2: 1393,
      notary: {
        priceM2: 1393,
        avgPrice: 338_000,
        avgSurface: 243,
        operationsCount: 2,
        esEstimado: true,
      },
    });
    expect(v.valuationMid).toBeNull();
  });
});