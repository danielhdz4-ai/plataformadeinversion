import { isRentAtYieldCeiling, resolveRentEstMonthly } from "@/lib/listing/rent-est";
import { grossRoiPct } from "@pi/roi-engine";

const MIN_REAL_COMPARABLES = 3;

/** Renta mostrada no debe ser el tope heurístico ~7,8 % bruto. */
export function isSyntheticYieldRent(
  salePrice: number,
  rentMonthly: number | null | undefined
): boolean {
  return isRentAtYieldCeiling(salePrice, rentMonthly);
}

/** ROI ~7,8 % derivado del tope de renta (artefacto precompute). */
export function isSyntheticYieldRoi(
  salePrice: number,
  rentMonthly: number | null | undefined,
  roiGross: number | null | undefined
): boolean {
  if (isSyntheticYieldRent(salePrice, rentMonthly)) return true;
  if (roiGross != null && Math.abs(roiGross - 7.8) <= 0.15) {
    const rent = resolveRentEstMonthly(salePrice, rentMonthly);
    if (rent != null && isRentAtYieldCeiling(salePrice, rent)) return true;
  }
  if (rentMonthly != null && salePrice >= 28_000) {
    const implied = grossRoiPct(salePrice, rentMonthly);
    if (Math.abs(implied - 7.8) <= 0.12 && isRentAtYieldCeiling(salePrice, rentMonthly)) return true;
  }
  return false;
}

/**
 * Renta publicable: comparables reales (≥3) o confianza alta (SERPAVI/comps sólidos),
 * nunca el techo 0,0065×precio.
 */
export function hasTrustworthyRentBasis(input: {
  price: number;
  rentEst: number | null | undefined;
  roiGross?: number | null;
  rentConfidence?: string | null;
  comparablesCount?: number | null;
}): boolean {
  const price = Number(input.price);
  const rent = resolveRentEstMonthly(price, input.rentEst);
  if (rent == null) return false;
  if (isSyntheticYieldRoi(price, rent, input.roiGross ?? null)) return false;

  const comps = Number(input.comparablesCount ?? 0);
  const conf = String(input.rentConfidence ?? "").toLowerCase();
  if (comps >= MIN_REAL_COMPARABLES) return true;
  if (conf === "high" && comps >= 1) return true;
  return false;
}

/** `is_listable`: comps o confianza; sin filtro techo 7,8 % / 0,0065×precio (Prompt 22). */
export function hasListableRentBasis(input: {
  price: number;
  rentEst: number | null | undefined;
  rentConfidence?: string | null;
  comparablesCount?: number | null;
}): boolean {
  const price = Number(input.price);
  const rent = resolveRentEstMonthly(price, input.rentEst);
  if (rent == null || rent < 150) return false;
  const comps = Number(input.comparablesCount ?? 0);
  const conf = String(input.rentConfidence ?? "").toLowerCase();
  if (comps >= MIN_REAL_COMPARABLES) return true;
  if (conf === "high" && comps >= 1) return true;
  if (comps >= 1 && conf !== "" && conf !== "low") return true;
  return false;
}