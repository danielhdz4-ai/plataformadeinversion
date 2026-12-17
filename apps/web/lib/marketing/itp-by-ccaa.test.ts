import { describe, expect, it } from "vitest";
import { DEFAULT_ITP_PCT, ITP_BY_CCAA } from "@/lib/marketing/itp";
import { fallbackItpPctForCcaa } from "@/lib/listing/tax-itp";

describe("ITP por comunidad autónoma", () => {
  it("cubre las 17 CCAA con porcentajes razonables (4–13 %)", () => {
    expect(ITP_BY_CCAA.length).toBeGreaterThanOrEqual(17);
    for (const row of ITP_BY_CCAA) {
      expect(row.pct, row.ccaa).toBeGreaterThanOrEqual(4);
      expect(row.pct, row.ccaa).toBeLessThanOrEqual(13);
      expect(row.slug.length).toBeGreaterThan(2);
    }
  });

  it("resuelve alias habituales por nombre de comunidad", () => {
    expect(fallbackItpPctForCcaa("Madrid")).toBe(6);
    expect(fallbackItpPctForCcaa("Comunidad de Madrid")).toBe(6);
    expect(fallbackItpPctForCcaa("Cataluña")).toBe(10);
    expect(fallbackItpPctForCcaa("Comunidad Valenciana")).toBe(10);
    expect(fallbackItpPctForCcaa("valencia")).toBe(10);
    expect(fallbackItpPctForCcaa("Andalucía")).toBe(7);
    expect(fallbackItpPctForCcaa("País Vasco")).toBe(4);
  });

  it("devuelve el tipo por defecto si la comunidad está vacía o no existe", () => {
    expect(fallbackItpPctForCcaa(null)).toBe(DEFAULT_ITP_PCT);
    expect(fallbackItpPctForCcaa("  ")).toBe(DEFAULT_ITP_PCT);
    expect(fallbackItpPctForCcaa("Atlántida")).toBe(DEFAULT_ITP_PCT);
  });
});
