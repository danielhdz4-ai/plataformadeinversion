import { isRentAtYieldCeiling } from "@/lib/listing/rent-est";

/** Renta tocando el techo heurístico (≈0,65 %/mes) no puede llevar confianza «high». */
export function effectiveRentConfidence(
  rentConfidence: string | null | undefined,
  salePrice: number,
  rentMonthly: number | null | undefined,
  comparablesCount?: number | null
): string | null {
  if (
    Number.isFinite(salePrice) &&
    salePrice >= 25_000 &&
    isRentAtYieldCeiling(salePrice, rentMonthly)
  ) {
    const n = comparablesCount ?? 0;
    if (n >= 3) return "medium";
    return "low";
  }
  return rentConfidence ?? null;
}