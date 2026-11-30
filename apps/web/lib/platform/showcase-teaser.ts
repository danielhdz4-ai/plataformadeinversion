/** Tarjetas «opacas» en plan Gratis (estilo escaparate premium). */
export function shouldTeaserLockListing(
  index: number,
  listingId: string,
  opts?: { score?: number | null; discountPct?: number | null }
): boolean {
  let h = 0;
  for (let i = 0; i < listingId.length; i++) h = (h * 31 + listingId.charCodeAt(i)) >>> 0;
  if (opts?.score != null && opts.score >= 70) h += 3;
  if (opts?.discountPct != null && opts.discountPct >= 12) h += 2;

  if (index < 3) return false;
  if (index % 4 === 3) return true;
  if (index % 5 === 2 && h % 3 === 0) return true;
  if ((opts?.score ?? 0) >= 72 && index >= 5 && h % 2 === 0) return true;
  return false;
}

export function withShowcaseTeasers<T extends { id: string; score?: number | null; discountPct?: number | null }>(
  items: T[],
  previewMode: boolean
): (T & { teaserLocked: boolean })[] {
  if (!previewMode) return items.map((item) => ({ ...item, teaserLocked: false }));
  return items.map((item, index) => ({
    ...item,
    teaserLocked: shouldTeaserLockListing(index, item.id, {
      score: item.score,
      discountPct: item.discountPct,
    }),
  }));
}