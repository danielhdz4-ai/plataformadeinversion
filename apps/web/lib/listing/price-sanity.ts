/**
 * Cordura de precios de anuncios de venta.
 * Hay portales que publican importes simbólicos (1–5.000 €) o errores de escala:
 * sin este filtro se cuelan como «oportunidades» y el feed dice 586 cuando en
 * realidad el catálogo usable es mucho mayor.
 */
export const SALE_PRICE_FLOOR = 15_000;
export const SALE_PRICE_CEILING = 12_000_000;

export function hasSaneSalePrice(price: number | null | undefined): boolean {
  const p = Number(price);
  if (!Number.isFinite(p)) return false;
  return p >= SALE_PRICE_FLOOR && p <= SALE_PRICE_CEILING;
}

/** Precio por m² implausible (menos de 120 €/m² en venta = dato roto). */
export function hasSanePricePerSqm(price: number, sqm: number | null | undefined): boolean {
  const s = Number(sqm);
  if (!Number.isFinite(s) || s <= 0) return true;
  return price / s >= 120;
}
