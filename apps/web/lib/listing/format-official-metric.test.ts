import { describe, expect, it } from "vitest";
import {
  formatOfficialMetricValue,
  ineIndexToYoYPctLabel,
  mivauTransactionVolumeMillionsEur,
} from "@/lib/listing/format-official-metric";

describe("formatOfficialMetricValue", () => {
  it("MIVAU VDP003: millones en BD (prod Madrid 2026-Q2)", () => {
    const millions = 466_206.9;
    expect(mivauTransactionVolumeMillionsEur(millions)).toBeCloseTo(466_206.9, 0);
    const text = formatOfficialMetricValue("mivau-vdp003", {
      transactions: 1397,
      transaction_value_eur_m: millions,
    });
    expect(text).toMatch(/1[\d.]*397 op\./);
    expect(text).toContain("466.206,9 M€");
    expect(text).not.toMatch(/0,5\s*M€/);
  });

  it("legacy MIVAU en euros enteros", () => {
    expect(mivauTransactionVolumeMillionsEur(466_206_900)).toBeCloseTo(466.2, 0);
  });

  it("no divide otra vez millones ya normalizados", () => {
    expect(mivauTransactionVolumeMillionsEur(291.7)).toBeCloseTo(291.7, 1);
  });

  it("IRAV nacional y VTE provincial en % directo", () => {
    expect(formatOfficialMetricValue("ine-irav-72975", { rent_index_yoy_pct: 2.32 })).toBe(
      "+2.3 % interanual"
    );
    expect(formatOfficialMetricValue("ine-vte-39364", { tourist_homes_yoy_pct: -3.4 })).toBe(
      "-3.4 % interanual"
    );
    expect(ineIndexToYoYPctLabel(128)).toBe("+28.0 % interanual");
  });
});