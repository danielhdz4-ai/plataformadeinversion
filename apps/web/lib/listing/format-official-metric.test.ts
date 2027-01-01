import { describe, expect, it } from "vitest";
import {
  formatOfficialMetricValue,
  ineIndexToYoYPctLabel,
  mivauTransactionVolumeMillionsEur,
} from "@/lib/listing/format-official-metric";

describe("formatOfficialMetricValue", () => {
  it("convierte importe MIVAU en euros a millones en pantalla", () => {
    const legacy = 466_206_900;
    expect(mivauTransactionVolumeMillionsEur(legacy)).toBeCloseTo(466.2, 0);
    const text = formatOfficialMetricValue("mivau-vdp003", {
      transactions: 1397,
      transaction_value_eur_m: legacy,
    });
    expect(text).toMatch(/1[\d.]*397 op\./);
    expect(text).toContain("466,2 M€");
    expect(text).not.toContain("466.206");
  });

  it("índice INE base 100 → variación interanual", () => {
    expect(ineIndexToYoYPctLabel(128)).toBe("+28.0 % interanual");
    expect(formatOfficialMetricValue("ine-irav-72975", { rent_index_yoy_pct: 102.5 })).toBe(
      "+2.5 % interanual"
    );
    expect(formatOfficialMetricValue("ine-vte-39364", { tourist_homes_index: 128 })).toBe(
      "+28.0 % interanual"
    );
  });
});