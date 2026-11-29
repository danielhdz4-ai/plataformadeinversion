/**
 * Calidad de datos del inventario.
 *
 * Los portales publican anuncios imposibles: «Piso 83 m² por 25.000 €» (299 €/m²),
 * habitualmente porque el precio está truncado, es un alquiler con opción a compra,
 * una subasta o una cesión. Mostrarlos como «chollo» destruye la credibilidad del
 * radar y contamina el ranking. Ningún metro cuadrado residencial en España baja de
 * ~400 € (zonas rurales deprimidas) ni sube de ~15.000 € (ultra-lujo prime).
 */
export const MIN_SANE_EUR_M2 = 380;
export const MAX_SANE_EUR_M2 = 16_000;

/** Un m² declarado por debajo de este umbral suele ser un garaje/trastero mal etiquetado. */
export const MIN_SANE_RESIDENTIAL_SQM = 20;

export function hasSanePricePerSqm(row: {
  price: number;
  sqm?: number | null;
}): boolean {
  const price = Number(row.price);
  const sqm = row.sqm != null ? Number(row.sqm) : null;
  if (!Number.isFinite(price) || price <= 0) return false;
  if (sqm == null || !Number.isFinite(sqm) || sqm <= 0) return true; // sin m² no se juzga
  if (sqm < MIN_SANE_RESIDENTIAL_SQM) return false;
  const m2 = price / sqm;
  return m2 >= MIN_SANE_EUR_M2 && m2 <= MAX_SANE_EUR_M2;
}
