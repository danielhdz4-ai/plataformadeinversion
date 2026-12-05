import { isCapitalOrLargeCityLabel, isRankable } from "@pi/engine";

/** Misma regla que el escáner para feed, home y alertas. */
export function isListingRankable(row: {
  price: number;
  sqm?: number | null;
  geocode_quality?: number | null;
  city?: string | null;
  status?: string | null;
  reserved?: boolean | null;
  price_implausible?: boolean | null;
}): boolean {
  if (row.status && row.status !== "active" && row.status !== "demo") return false;
  return isRankable(
    {
      price: row.price,
      sqm: row.sqm,
      geocode_quality: row.geocode_quality,
      city: row.city,
      reserved: Boolean(row.reserved),
      price_implausible: row.price_implausible ?? false,
    },
    { isCapitalOrLargeCity: isCapitalOrLargeCityLabel(null, row.city ?? null) }
  ).ok;
}