/**
 * Chollos = inventario económico a nivel nacional (comprar para alquilar o reformar y vender).
 * Criterios distintos del feed de Oportunidades (descuento/score frente al mercado).
 */

import { isNonStandardValuationTypology } from "@pi/engine/gate";
import { isPriceSuspect } from "@/lib/listing/price-suspect";

export type CholloStrategy = "any" | "rent" | "flip";

export const CHOLLOS_PRICE_MIN_DEFAULT = 15_000;
/** Tope del selector de precio en UI. */
export const CHOLLOS_PRICE_MAX_CEILING = 500_000;
export const CHOLLOS_PRICE_MAX_DEFAULT = 150_000;
export const CHOLLOS_MAX_AGE_DAYS = 60;
/** Techo €/m² para considerar el anuncio “barato” en su contexto. */
export const CHOLLOS_MAX_EUR_PER_SQM = 2_800;

export type CholloCandidate = {
  price: number;
  sqm: number | null;
  roiGross: number | null;
  discountPct?: number | null;
  pricePerSqm?: number | null;
  scrapedAt?: string | null;
  bedrooms?: number | null;
  title?: string | null;
  propertyKind?: string | null;
  priceSuspect?: boolean;
  /** Score de oportunidad G2 (obligatorio: chollos solo score >= 60). */
  score?: number | null;
  /** Descuento verificado G2 (obligatorio: chollos solo verificados). */
  discountVerified?: boolean | null;
};

/** Umbral mínimo de score para chollos (G2 verificado). */
export const CHOLLOS_MIN_SCORE = 60;

export function qualifiesAsChollo(
  row: CholloCandidate,
  opts?: { priceMin?: number; priceMax?: number; maxEurPerSqm?: number }
): boolean {
  const priceMin = opts?.priceMin ?? CHOLLOS_PRICE_MIN_DEFAULT;
  const priceMax = opts?.priceMax ?? CHOLLOS_PRICE_MAX_DEFAULT;
  const maxEur = opts?.maxEurPerSqm ?? CHOLLOS_MAX_EUR_PER_SQM;
  const price = row.price;
  if (!Number.isFinite(price) || price < priceMin || price > priceMax) return false;
  if (row.priceSuspect || isPriceSuspect(price)) return false;
  if (isNonStandardValuationTypology(row.title, row.propertyKind)) return false;
  // Chollos: solo verificado G2 y score >= 60.
  if (row.discountVerified !== true) return false;
  if (row.score == null || !Number.isFinite(Number(row.score)) || Number(row.score) < CHOLLOS_MIN_SCORE) {
    return false;
  }

  const sqm = row.sqm;
  if (sqm == null || sqm <= 0) return false;
  if (sqm < 22) return false;
  if (sqm >= 350 && price < 40_000) return false;
  const eurM2 = price / sqm;
  if (eurM2 > maxEur) return false;
  if (eurM2 < 80) return false;

  return true;
}

export function scoreCholloRow(
  row: CholloCandidate,
  strategy: CholloStrategy = "any"
): number {
  const price = row.price;
  const sqm = row.sqm;
  const roi = row.roiGross ?? 0;
  const discount = row.discountPct ?? 0;
  const eurM2 = sqm && sqm > 0 ? price / sqm : row.pricePerSqm ?? 9999;

  let s = 0;
  if (price <= 60_000) s += 28;
  else if (price <= 90_000) s += 22;
  else if (price <= 120_000) s += 16;
  else s += 10;

  if (eurM2 < 900) s += 22;
  else if (eurM2 < 1_200) s += 16;
  else if (eurM2 < 1_600) s += 10;
  else if (eurM2 < 2_000) s += 5;

  if (strategy === "rent" || strategy === "any") {
    if (roi >= 8) s += 24;
    else if (roi >= 6.5) s += 18;
    else if (roi >= 5) s += 10;
  }

  if (strategy === "flip" || strategy === "any") {
    if (discount >= 15) s += 20;
    else if (discount >= 8) s += 12;
    if (price <= 75_000 && sqm != null && sqm >= 45) s += 8;
  }

  if (row.scrapedAt) {
    const age = Math.floor((Date.now() - Date.parse(row.scrapedAt)) / 86400000);
    if (age <= 5) s += 8;
    else if (age <= 14) s += 4;
  }

  if (row.priceSuspect) s = Math.max(0, s - 40);

  return Math.min(100, Math.max(0, s));
}