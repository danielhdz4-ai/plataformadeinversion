/**
 * Criterio único para ranking (escáner, feed, home). Verdad antes que cobertura.
 */

export type DataConfidenceLetter = "A" | "B" | "C";

export type IsRankableInput = {
  price: number;
  sqm: number | null | undefined;
  geocode_quality?: number | null;
  city?: string | null;
  reserved?: boolean;
  duplicate_of?: string | null;
  /** Si la ingesta ya marcó precio dudoso, excluir siempre. */
  price_implausible?: boolean | null;
};

export type IsRankableContext = {
  /** Capital o municipio >100k (regla <400 €/m²). */
  isCapitalOrLargeCity?: boolean;
  /** Mediana €/m² del CP; precio <30 % de mediana ⇒ implausible. */
  cpMedianPricePerSqm?: number | null;
};

const SQM_MIN = 15;
const SQM_MAX = 600;
const CAPITAL_MIN_PPSM = 400;
const ABS_MIN_PPSM = 300;
const MEDIAN_FRACTION = 0.3;

const CAPITAL_RE =
  /madrid|barcelona|valencia|sevilla|málaga|malaga|bilbao|zaragoza|murcia|palma|las palmas|alicante|córdoba|cordoba/i;

export function isCapitalOrLargeCityLabel(label?: string | null, city?: string | null): boolean {
  return CAPITAL_RE.test(label ?? "") || CAPITAL_RE.test(city ?? "");
}

export function hasDefensibleGeocodeQuality(geocodeQuality: number | null | undefined): boolean {
  if (geocodeQuality == null) return false;
  return geocodeQuality < 5;
}

export function isSqmPlausible(sqm: number | null | undefined): sqm is number {
  if (sqm == null || !Number.isFinite(sqm)) return false;
  return sqm >= SQM_MIN && sqm <= SQM_MAX;
}

export function isPriceImplausible(
  price: number,
  sqm: number | null | undefined,
  ctx: IsRankableContext = {}
): boolean {
  if (!Number.isFinite(price) || price <= 0) return true;
  const s = sqm != null && Number.isFinite(sqm) ? sqm : null;
  if (s != null && s > 0) {
    const ppsm = price / s;
    if ((ctx.isCapitalOrLargeCity ?? false) && ppsm < CAPITAL_MIN_PPSM) return true;
    if (ppsm < ABS_MIN_PPSM) return true;
    const med = ctx.cpMedianPricePerSqm;
    if (med != null && med > 0 && ppsm < med * MEDIAN_FRACTION) return true;
  }
  return false;
}

export type IsRankableResult =
  | { ok: true }
  | {
      ok: false;
      reason: "reserved" | "duplicate" | "geo" | "sqm" | "price" | "price_flag";
    };

export function isRankable(
  listing: IsRankableInput,
  ctx: IsRankableContext = {}
): IsRankableResult {
  if (listing.reserved) return { ok: false, reason: "reserved" };
  if (listing.duplicate_of) return { ok: false, reason: "duplicate" };
  if (listing.price_implausible) return { ok: false, reason: "price_flag" };
  if (!hasDefensibleGeocodeQuality(listing.geocode_quality)) {
    return { ok: false, reason: "geo" };
  }
  if (!isSqmPlausible(listing.sqm)) return { ok: false, reason: "sqm" };
  const capital =
    ctx.isCapitalOrLargeCity ??
    isCapitalOrLargeCityLabel(null, listing.city ?? null);
  if (isPriceImplausible(listing.price, listing.sqm, { ...ctx, isCapitalOrLargeCity: capital })) {
    return { ok: false, reason: "price" };
  }
  return { ok: true };
}