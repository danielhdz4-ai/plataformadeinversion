import { describe, expect, it } from "vitest";
import { searchSpainPlacesIndex } from "@/lib/map/spain-places-index";
import { normalizePlaceQuery } from "@/lib/map/normalize-place-query";

describe("normalizePlaceQuery", () => {
  it("quita acentos y apostrofes", () => {
    expect(normalizePlaceQuery("L'Hospitalet")).toBe("lhospitalet");
    expect(normalizePlaceQuery("  Gràcia  ")).toBe("gracia");
  });
});

describe("searchSpainPlacesIndex", () => {
  it("resuelve municipio sin tilde", () => {
    const hits = searchSpainPlacesIndex("hospitalet de llobregat");
    expect(hits.length).toBeGreaterThan(0);
    expect(hits[0]!.label.toLowerCase()).toContain("hospitalet");
    expect(hits[0]!.bbox).not.toBeNull();
  });

  it("resuelve CP por tier2 badalona", () => {
    const hits = searchSpainPlacesIndex("badalona");
    expect(hits[0]?.label).toMatch(/Badalona/i);
  });

  it("resuelve barrios barcelona", () => {
    for (const q of ["sants", "gracia", "eixample barcelona"]) {
      const hits = searchSpainPlacesIndex(q);
      expect(hits.length, q).toBeGreaterThan(0);
      expect(hits[0]!.bbox).not.toBeNull();
    }
  });

  it("resuelve CP numérico vía geocode (no índice)", () => {
    expect(searchSpainPlacesIndex("08940")).toEqual([]);
  });
});