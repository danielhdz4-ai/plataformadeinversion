/**
 * Precios placeholder: redondo repetido en el mismo portal + señales de anuncio basura.
 * Marcar en UI/API; no lista fija de importes.
 */

export const PRICE_SUSPECT_MIN_PORTAL_REPEATS = 5;
export const PRICE_SUSPECT_LARGE_SQM = 350;
export const PRICE_SUSPECT_LOW_EUR_M2 = 80;

/** Legacy: exclusiones mínimas en queries SQL (importes placeholder recurrentes). */
export const PLACEHOLDER_ROUND_PRICES = [1, 15_000, 19_000, 20_000] as const;

export function isRoundListingPrice(price: number): boolean {
  if (!Number.isFinite(price) || price < 1_000) return false;
  return price % 1_000 === 0;
}

export type PriceSuspectContext = {
  price: number;
  sqm: number | null;
  /** Veces que este portal repite exactamente este precio en el lote cargado. */
  portalPriceRepeatCount?: number;
};

export function isPriceSuspect(ctx: PriceSuspectContext | number): boolean {
  if (typeof ctx === "number") {
    return (PLACEHOLDER_ROUND_PRICES as readonly number[]).includes(ctx);
  }
  const { price, sqm } = ctx;
  if (!Number.isFinite(price)) return true;
  if ((PLACEHOLDER_ROUND_PRICES as readonly number[]).includes(price)) return true;
  const repeats = ctx.portalPriceRepeatCount ?? 0;
  if (!isRoundListingPrice(price) || repeats < PRICE_SUSPECT_MIN_PORTAL_REPEATS) {
    return false;
  }
  if (sqm == null || sqm <= 0) return true;
  const eurM2 = price / sqm;
  if (eurM2 < PRICE_SUSPECT_LOW_EUR_M2) return true;
  if (sqm >= PRICE_SUSPECT_LARGE_SQM) return true;
  return true;
}

/** Mapa `(portal|price) -> count` para un lote de filas. */
export function countPortalRoundPrices(
  rows: { price: number; source_portal?: string | null }[]
): Map<string, number> {
  const counts = new Map<string, number>();
  for (const r of rows) {
    const price = Number(r.price);
    if (!isRoundListingPrice(price)) continue;
    const portal = (r.source_portal ?? "unknown").toLowerCase();
    const key = `${portal}|${Math.round(price)}`;
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return counts;
}

export function portalPriceRepeatCount(
  counts: Map<string, number>,
  price: number,
  sourcePortal?: string | null
): number {
  if (!isRoundListingPrice(price)) return 0;
  const portal = (sourcePortal ?? "unknown").toLowerCase();
  return counts.get(`${portal}|${Math.round(price)}`) ?? 0;
}