import { isRentAtYieldCeiling } from "@/lib/listing/rent-est";

/** 0.0065 × 12 — techo heurístico del job precompute-roi. */
export const HEURISTIC_GROSS_ROI_PCT = 0.0065 * 12 * 100;

export type GrossRoiDisplayInput = {
  roiPct: number | null | undefined;
  rentConfidence?: string | null;
  comparablesCount?: number | null;
  salePrice?: number;
  rentEstMonthly?: number | null;
};

/**
 * ROI mostrable en UI: oculta el 7,8 % artificial (renta tocada al techo sin comparables
 * defendibles) y devuelve null en lugar de engañar en mapa/feed.
 */
export function grossRoiForDisplay(
  roiPct: number | null | undefined,
  rentConfidence: string | null | undefined,
  comparablesCount: number | null | undefined,
  opts?: { salePrice?: number; rentEstMonthly?: number | null }
): number | null {
  return grossRoiForDisplayDetailed({
    roiPct,
    rentConfidence,
    comparablesCount,
    salePrice: opts?.salePrice,
    rentEstMonthly: opts?.rentEstMonthly,
  });
}

export function grossRoiForDisplayDetailed(input: GrossRoiDisplayInput): number | null {
  const { roiPct, rentConfidence, comparablesCount, salePrice, rentEstMonthly } = input;
  if (roiPct == null || !Number.isFinite(roiPct) || roiPct <= 0 || roiPct > 50) return null;

  const conf = String(rentConfidence ?? "").toLowerCase();
  const comps = comparablesCount ?? 0;

  if (
    salePrice != null &&
    salePrice >= 25_000 &&
    isRentAtYieldCeiling(salePrice, rentEstMonthly ?? null)
  ) {
    if (conf !== "high" || comps < 4) return null;
  }

  if (comps < 2 && (conf === "low" || conf === "")) {
    if (Math.abs(roiPct - HEURISTIC_GROSS_ROI_PCT) < 0.25) return null;
  }

  if (comps < 4 && conf !== "high" && Math.abs(roiPct - HEURISTIC_GROSS_ROI_PCT) < 0.15) {
    return null;
  }

  return roiPct;
}