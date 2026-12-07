import { grossRoiPct } from "@pi/roi-engine";
import { resolveListingGrossRoiPct } from "@/lib/listing/gross-roi";
import { resolveRentEstMonthly } from "@/lib/listing/rent-est";
import { monthlyRentFromSerpavi } from "@/lib/listing/serpavi-rent";
import type { SerpaviMunicipalRent } from "@/lib/listing/summary-types";

export type UnifiedRentBasis = "comps" | "serpavi" | "stored";

export type UnifiedRentRoi = {
  rentMonthly: number;
  grossRoiPct: number;
  rentBasis: UnifiedRentBasis;
  /** True si la renta se ajustó a SERPAVI (±30 % o fallback). */
  rentEstimated: boolean;
};

const SERPAVI_TOLERANCE = 0.3;

function roundRoi(pct: number): number {
  return Math.round(pct * 10) / 10;
}

/**
 * Renta y ROI bruto únicos para feed, ficha, comparador y escáner.
 * ROI = renta×12/precio (siempre numérico si hay renta válida).
 */
export function resolveUnifiedRentAndGrossRoi(input: {
  price: number;
  sqm: number | null;
  storedRent: number | null;
  storedRoiGross?: number | null;
  serpavi?: SerpaviMunicipalRent | null;
}): UnifiedRentRoi | null {
  const price = Number(input.price);
  if (!Number.isFinite(price) || price < 28_000) return null;

  let rent = resolveRentEstMonthly(price, input.storedRent);
  let basis: UnifiedRentBasis = rent != null ? "comps" : "stored";
  let estimated = false;

  const serpaviRent = monthlyRentFromSerpavi(input.serpavi ?? null, input.sqm, price);

  if (rent != null && serpaviRent != null && serpaviRent > 0) {
    const delta = Math.abs(rent - serpaviRent) / serpaviRent;
    if (delta > SERPAVI_TOLERANCE) {
      rent = serpaviRent;
      basis = "serpavi";
      estimated = true;
    }
  } else if (rent == null && serpaviRent != null) {
    rent = serpaviRent;
    basis = "serpavi";
    estimated = true;
  }

  if (rent == null || rent < 150) return null;

  const fromFormula = grossRoiPct(price, rent);
  const raw =
    fromFormula > 0 && fromFormula <= 50
      ? fromFormula
      : resolveListingGrossRoiPct(price, rent, input.storedRoiGross ?? null);
  if (raw == null || raw <= 0 || raw > 50) return null;

  return {
    rentMonthly: rent,
    grossRoiPct: roundRoi(raw),
    rentBasis: basis,
    rentEstimated: estimated,
  };
}