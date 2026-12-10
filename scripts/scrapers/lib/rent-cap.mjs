import { RENT_MAX_EUR, RENT_MIN_EUR, isPlausibleMonthlyRent } from "./rent-plausible.mjs";

/** Techo mensual coherente con el precio de venta (~8% bruto anual máx. en heurística). */
export function capRentEstForSalePrice(rentEst, salePrice) {
  const price = Number(salePrice);
  let rent = Math.round(Number(rentEst));
  if (!Number.isFinite(price) || price <= 0 || !isPlausibleMonthlyRent(rent)) return null;
  rent = Math.min(rent, RENT_MAX_EUR);
  rent = Math.max(rent, RENT_MIN_EUR);
  return isPlausibleMonthlyRent(rent) ? rent : null;
}
