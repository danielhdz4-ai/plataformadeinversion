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

/**
 * Coherencia entre la superficie del anuncio (útil) y la catastral (construida).
 * La construida debe ser igual o mayor que la útil, pero si difieren más de este
 * umbral el anuncio está mal clasificado, es otra vivienda del edificio o tiene
 * una ampliación no registrada. En ese caso la superficie del anuncio no se usa
 * para valorar: se prefiere la catastral.
 */
export const MAX_SQM_MISMATCH_PCT = 40;

export function sqmMismatchPct(listingSqm: number | null, catastralSqm: number | null): number | null {
  if (listingSqm == null || catastralSqm == null) return null;
  if (!(listingSqm > 0) || !(catastralSqm > 0)) return null;
  return ((listingSqm - catastralSqm) / catastralSqm) * 100;
}

export type SqmVerdict = {
  /** Superficie que deben usar valoración y €/m². */
  sqm: number;
  source: "listing" | "catastro";
  /** Desviación usada del anuncio sobre la catastral (negativa = anuncio menor). */
  mismatchPct: number | null;
  inconsistent: boolean;
};

export function resolveCoherentSqm(
  listingSqm: number | null,
  catastralSqm: number | null
): SqmVerdict | null {
  if (listingSqm == null && catastralSqm == null) return null;
  if (listingSqm == null) return { sqm: catastralSqm!, source: "catastro", mismatchPct: null, inconsistent: false };
  if (catastralSqm == null) return { sqm: listingSqm, source: "listing", mismatchPct: null, inconsistent: false };
  const mismatch = sqmMismatchPct(listingSqm, catastralSqm)!;
  const inconsistent = Math.abs(mismatch) > MAX_SQM_MISMATCH_PCT;
  // Si hay incoherencia, la catastral es la medición oficial.
  return inconsistent
    ? { sqm: catastralSqm, source: "catastro", mismatchPct: mismatch, inconsistent: true }
    : { sqm: listingSqm, source: "listing", mismatchPct: mismatch, inconsistent: false };
}
