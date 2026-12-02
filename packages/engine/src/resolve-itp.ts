/** Tipos ITP por CCAA — misma tabla semántica que `tax_rules` y `lib/marketing/itp.ts`. */
export const ITP_BY_CCAA: Record<string, number> = {
  Andalucía: 7,
  Aragón: 8,
  "Principado de Asturias": 8,
  Asturias: 8,
  "Illes Balears": 8,
  Baleares: 8,
  Canarias: 6.5,
  Cantabria: 10,
  "Castilla-La Mancha": 9,
  "Castilla y León": 8,
  Cataluña: 10,
  "Comunitat Valenciana": 10,
  Extremadura: 8,
  Galicia: 9,
  "Comunidad de Madrid": 6,
  Madrid: 6,
  "Región de Murcia": 8,
  Murcia: 8,
  "Comunidad Foral de Navarra": 6,
  Navarra: 6,
  "País Vasco": 4,
  "La Rioja": 7,
};

/** Default cuando no hay CCAA ni fila en BD (unificar tarjeta + ficha: 10 % genérico documentado). */
export const DEFAULT_ITP_PCT = 10;

export function resolveItpPct(ccaa: string | null | undefined, fromDb?: number | null): number {
  if (fromDb != null && Number.isFinite(fromDb) && fromDb > 0 && fromDb <= 15) return fromDb;
  if (!ccaa?.trim()) return DEFAULT_ITP_PCT;
  const key = ccaa.trim();
  return ITP_BY_CCAA[key] ?? DEFAULT_ITP_PCT;
}