import type { SerpaviMunicipalRent } from "@/lib/listing/summary-types";
import { resolveRentEstMonthly } from "@/lib/listing/rent-est";

/** Renta mensual municipal SERPAVI (€/m² · mes × m² del anuncio). */
export function monthlyRentFromSerpavi(
  serpavi: SerpaviMunicipalRent | null | undefined,
  sqm: number | null | undefined,
  salePrice: number
): number | null {
  if (!serpavi?.rentM2Month || sqm == null || sqm <= 0) return null;
  const raw = Math.round(serpavi.rentM2Month * sqm);
  return resolveRentEstMonthly(salePrice, raw);
}