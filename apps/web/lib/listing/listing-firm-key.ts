/** Misma firma que el feed (`firm_rn` en `refresh_feed_showcase`). */
export function listingFirmKey(input: {
  city?: string | null;
  price: number;
  sqm?: number | null;
  bedrooms?: number | null;
}): string {
  const city = (input.city ?? "").trim().toLowerCase();
  return `${city}:${Math.round(Number(input.price))}:${Math.round(Number(input.sqm ?? 0))}:${input.bedrooms ?? -1}`;
}

export function dedupeByListingFirm<
  T extends {
    id: string;
    city?: string | null;
    price: number;
    sqm?: number | null;
    bedrooms?: number | null;
  },
>(items: T[]): T[] {
  const seen = new Set<string>();
  const out: T[] = [];
  for (const item of items) {
    const key = listingFirmKey(item);
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(item);
  }
  return out;
}