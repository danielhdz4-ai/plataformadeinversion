/** Marcas de tiempo coherentes en todos los upserts de listings (nuevo en radar = created_at). */
export function listingScrapeTimestamps(now = new Date()) {
  const iso = now.toISOString();
  return { scraped_at: iso, last_seen_at: iso };
}