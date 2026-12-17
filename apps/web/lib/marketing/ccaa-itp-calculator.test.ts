import { describe, expect, it } from "vitest";
import { ITP_BY_CCAA } from "@/lib/marketing/itp";
import {
  DEFAULT_CCAA,
  itpPctForCcaaName,
  resolveCcaaName,
} from "@/components/calculator/RoiCalculatorApp";
import { ccaaFromPostalCode } from "@/lib/spain/ccaa-from-postal";

describe("Selector CCAA → ITP en la calculadora", () => {
  it("cubre 17 CCAA + Ceuta y Melilla", () => {
    const names = ITP_BY_CCAA.map((r) => r.ccaa);
    expect(names).toContain("Ceuta");
    expect(names).toContain("Melilla");
    expect(ITP_BY_CCAA.length).toBeGreaterThanOrEqual(19);
  });

  it("Cataluña 10 %, Madrid 6 %, Andalucía 7 %, Canarias 6,5 %", () => {
    expect(itpPctForCcaaName("Cataluña")).toBe(10);
    expect(itpPctForCcaaName("Comunidad de Madrid")).toBe(6);
    expect(itpPctForCcaaName("Andalucía")).toBe(7);
    expect(itpPctForCcaaName("Canarias")).toBe(6.5);
    expect(itpPctForCcaaName("Ceuta")).toBe(4);
    expect(itpPctForCcaaName("Melilla")).toBe(4);
    expect(itpPctForCcaaName("no-existe")).toBeNull();
  });

  it("preselecciona CCAA por defecto si no llega el inmueble", () => {
    expect(DEFAULT_CCAA).toBe("Comunidad de Madrid");
    expect(resolveCcaaName(null)).toBeNull();
    expect(resolveCcaaName("")).toBeNull();
    expect(itpPctForCcaaName(DEFAULT_CCAA)).toBe(6);
  });

  it("soporta ?ccaa= con nombre, slug y alias sin acentos", () => {
    expect(resolveCcaaName("Cataluña")).toBe("Cataluña");
    expect(resolveCcaaName("cataluna")).toBe("Cataluña");
    expect(resolveCcaaName("catalunya")).toBe("Cataluña");
    expect(resolveCcaaName("madrid")).toBe("Comunidad de Madrid");
    expect(resolveCcaaName("andalucia")).toBe("Andalucía");
    expect(resolveCcaaName("comunitat-valenciana")).toBe("Comunitat Valenciana");
    expect(resolveCcaaName("pais vasco")).toBe("País Vasco");
    expect(resolveCcaaName("baleares")).toBe("Illes Balears");
    expect(itpPctForCcaaName("cataluna")).toBe(10);
    expect(itpPctForCcaaName("madrid")).toBe(6);
  });

  it("preselecciona la CCAA desde el CP de la ficha", () => {
    expect(ccaaFromPostalCode("08001")).toBe("Cataluña");
    expect(ccaaFromPostalCode("28001")).toBe("Comunidad de Madrid");
    expect(ccaaFromPostalCode("41001")).toBe("Andalucía");
    expect(ccaaFromPostalCode("35001")).toBe("Canarias");
    expect(ccaaFromPostalCode("46001")).toBe("Comunitat Valenciana");
    expect(ccaaFromPostalCode("99999")).toBeNull();
  });
});
