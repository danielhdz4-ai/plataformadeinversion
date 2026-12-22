/** Vitrina pública: mismo criterio que `refresh_feed_showcase` v15 (última señal del scraper). */
export const SHOWCASE_MAX_SEEN_DAYS = 21;

export function listingSeenWithinShowcaseWindow(
  scrapedAt: string | null | undefined,
  lastSeenAt?: string | null,
  maxDays: number = SHOWCASE_MAX_SEEN_DAYS
): boolean {
  const iso = lastSeenAt?.trim() || scrapedAt?.trim();
  if (!iso) return false;
  const t = Date.parse(iso);
  if (!Number.isFinite(t)) return false;
  const ageDays = Math.floor((Date.now() - t) / 86_400_000);
  return ageDays <= maxDays;
}