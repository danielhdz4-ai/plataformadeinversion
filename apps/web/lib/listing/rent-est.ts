export const RENT_MIN = 150;
export const RENT_MAX = 15_000;

/** Techo mensual coherente con venta (~7,8 % bruto). Misma regla que `rent-cap.mjs` en precompute. */
export function monthlyRentCapForSalePrice(salePrice: number): number | null {
  const price = Number(salePrice);
  if (!Number.isFinite(price) || price < 25_000) return null;
  return Math.min(RENT_MAX, Math.max(RENT_MIN, Math.round(price * 0.0065)));
}

/** True si la renta guardada coincide con el techo heurístico (ROI artificial ~7,8 %). */
export function isRentAtYieldCeiling(salePrice: number, rentMonthly: number | null | undefined): boolean {
  const cap = monthlyRentCapForSalePrice(salePrice);
  if (cap == null || rentMonthly == null) return false;
  return Math.abs(Math.round(rentMonthly) - cap) <= 2;
}

/** Alquiler mostrable: rango mensual y coherente con precio de venta. */
export function resolveRentEstMonthly(
  salePrice: number,
  rentEst: number | null | undefined
): number | null {
  const price = Number(salePrice);
  const rent = rentEst != null ? Math.round(Number(rentEst)) : null;
  if (!Number.isFinite(price) || price < 25_000 || rent == null) return null;
  if (rent < RENT_MIN || rent > RENT_MAX) return null;
  const maxByPrice = Math.min(RENT_MAX, Math.max(RENT_MIN, Math.round(price * 0.0065)));
  if (rent > maxByPrice) return null;
  return rent;
}
