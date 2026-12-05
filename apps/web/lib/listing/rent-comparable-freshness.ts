/** Alquileres usados como comparable: solo vistos recientemente en scrape. */
export const RENT_COMPARABLE_MAX_AGE_DAYS = Number(
  process.env.RENT_COMPARABLE_MAX_AGE_DAYS ?? "7"
);

export function rentComparableFreshSinceIso(
  days: number = RENT_COMPARABLE_MAX_AGE_DAYS
): string {
  const d = Number.isFinite(days) && days > 0 ? days : 7;
  return new Date(Date.now() - d * 86_400_000).toISOString();
}