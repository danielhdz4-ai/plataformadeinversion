import {
  hasDefensibleGeocodeQuality,
  isCapitalOrLargeCityLabel,
  isRankable,
} from "@pi/engine";
import {
  hasSanePricePerSqm,
  hasSaneSalePrice,
  SALE_PRICE_FLOOR,
} from "@/lib/listing/price-sanity";

const CAPITAL_CITY_RE =
  /madrid|barcelona|valencia|sevilla|málaga|malaga|bilbao|zaragoza|murcia|palma|las palmas|alicante|córdoba|cordoba/i;

export type ScanGeoContext = {
  centerLng?: number;
  centerLat?: number;
  radiusKm?: number;
  placeLabel?: string | null;
};

export function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const r = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) ** 2;
  return 2 * r * Math.asin(Math.sqrt(a));
}

export function isCapitalArea(ctx: ScanGeoContext, city?: string | null): boolean {
  return isCapitalOrLargeCityLabel(ctx.placeLabel, city);
}

/** geocode_quality ≥ 5 = centro de ciudad/CP, no dirección fiable (A6.3). */
export function hasDefensibleGeocode(geocodeQuality: number | null | undefined): boolean {
  return hasDefensibleGeocodeQuality(geocodeQuality);
}

export function passesScanDistanceGate(
  pin: { lng: number; lat: number } | undefined,
  ctx: ScanGeoContext
): boolean {
  if (ctx.centerLng == null || ctx.centerLat == null || ctx.radiusKm == null) return true;
  if (!pin) return false;
  const km = haversineKm(ctx.centerLat, ctx.centerLng, pin.lat, pin.lng);
  return km <= ctx.radiusKm * 1.15 + 0.3;
}

/**
 * CP cuyo centroide está fuera del radio del escáner (p. ej. 28033 dentro de radio 2 km
 * porque el pin cayó en centroide de ciudad).
 */
export function passesPostalCentroidDistanceGate(
  postalCode: string | null | undefined,
  cpCentroid: { lat: number; lng: number } | undefined,
  ctx: ScanGeoContext
): boolean {
  if (ctx.centerLng == null || ctx.centerLat == null || ctx.radiusKm == null) return true;
  const cp = postalCode?.replace(/\D/g, "").slice(0, 5);
  if (!cp || cp.length !== 5) return true;
  if (!cpCentroid) return true;
  const km = haversineKm(ctx.centerLat, ctx.centerLng, cpCentroid.lat, cpCentroid.lng);
  return km <= ctx.radiusKm * 1.12 + 0.25;
}

/** Precio no defendible para ranking de scan (A6.4). */
export function isScanPriceImplausible(
  price: number,
  sqm: number | null | undefined,
  ctx: ScanGeoContext,
  city?: string | null
): boolean {
  if (!hasSaneSalePrice(price)) return true;
  if (!hasSanePricePerSqm(price, sqm)) return true;
  const s = sqm != null ? Number(sqm) : null;
  if (s != null && s > 0) {
    const perSqm = price / s;
    if (isCapitalArea(ctx, city) && perSqm < 400) return true;
    if (perSqm < 300) return true;
  }
  if (price < SALE_PRICE_FLOOR && s != null && s >= 35) return true;
  return false;
}

export type ScanListingQualityInput = {
  id: string;
  price: number;
  sqm: number | null;
  city?: string | null;
  postal_code?: string | null;
  geocode_quality?: number | null;
  title?: string | null;
};

export function isEligibleForScanRanking(
  listing: ScanListingQualityInput,
  pin: { lng: number; lat: number } | undefined,
  ctx: ScanGeoContext,
  opts?: {
    skipDistanceCheck?: boolean;
    cpCentroid?: { lat: number; lng: number };
  }
): { ok: true } | { ok: false; reason: "geo" | "distance" | "price" | "sqm" } {
  const rank = isRankable(
    {
      price: listing.price,
      sqm: listing.sqm,
      geocode_quality: listing.geocode_quality,
      city: listing.city,
    },
    { isCapitalOrLargeCity: isCapitalArea(ctx, listing.city) }
  );
  if (!rank.ok) {
    if (rank.reason === "geo") return { ok: false, reason: "geo" };
    if (rank.reason === "sqm") return { ok: false, reason: "sqm" };
    return { ok: false, reason: "price" };
  }
  if (!opts?.skipDistanceCheck && !passesScanDistanceGate(pin, ctx)) {
    return { ok: false, reason: "distance" };
  }
  if (
    !opts?.skipDistanceCheck &&
    !passesPostalCentroidDistanceGate(listing.postal_code, opts?.cpCentroid, ctx)
  ) {
    return { ok: false, reason: "distance" };
  }
  if (isScanPriceImplausible(listing.price, listing.sqm, ctx, listing.city)) {
    return { ok: false, reason: "price" };
  }
  return { ok: true };
}

/** Mismo precio y renta → un solo anuncio (A6.5). */
export function dedupeScanListingsByPriceRent<
  T extends { id: string; price: number; sqm: number | null },
>(
  rows: T[],
  rentById: Map<string, number | null>
): T[] {
  const best = new Map<string, T>();
  for (const row of rows) {
    const rent = rentById.get(row.id);
    const rentKey = rent != null && rent > 0 ? Math.round(rent) : 0;
    const key = `${Math.round(Number(row.price))}|${rentKey}`;
    const prev = best.get(key);
    if (!prev) {
      best.set(key, row);
      continue;
    }
    const sqmA = row.sqm ?? 0;
    const sqmB = prev.sqm ?? 0;
    if (sqmA > sqmB) best.set(key, row);
  }
  return [...best.values()];
}

export function scanGeoContextFromFilters(
  filters: Record<string, unknown>
): ScanGeoContext {
  const center = filters.center as { lng?: number; lat?: number } | undefined;
  const radiusKm = typeof filters.radiusKm === "number" ? filters.radiusKm : undefined;
  const placeLabel =
    typeof filters.placeLabel === "string" ? filters.placeLabel : undefined;
  return {
    centerLng: center?.lng,
    centerLat: center?.lat,
    radiusKm,
    placeLabel,
  };
}