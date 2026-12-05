/** Preferimos anuncios vistos en scrape reciente; si no hay en radio, ampliamos ventana en silencio. */
export const RENT_COMPARABLE_MAX_AGE_DAYS = Number(
  process.env.RENT_COMPARABLE_MAX_AGE_DAYS ?? "7"
);

export const RENT_COMPARABLE_FALLBACK_FRESH_DAYS = [
  RENT_COMPARABLE_MAX_AGE_DAYS,
  Math.max(RENT_COMPARABLE_MAX_AGE_DAYS, 21),
  45,
] as const;

export function rentComparableFreshSinceIso(
  days: number = RENT_COMPARABLE_MAX_AGE_DAYS
): string {
  const d = Number.isFinite(days) && days > 0 ? days : 7;
  return new Date(Date.now() - d * 86_400_000).toISOString();
}