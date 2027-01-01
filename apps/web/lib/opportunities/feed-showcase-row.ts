import { CDN_PUBLIC_MEDIUM, CDN_PAID_PRIVATE } from "@/lib/api/cdn-cache";
import { cleanListingTitle, resolveListingPropertyKind } from "@/lib/listing/display-title";
import { resolveListingSqm } from "@/lib/listing/resolve-sqm";
import { ACTIVE_ENGINE_VERSION } from "@/lib/engine-v2/constants";
import {
  displayDiscountFromShowcaseRow,
  displayRoiFromShowcaseRow,
  impliedDiscountFromValuation,
} from "@/lib/listing/showcase-surface-policy";
import type { OpportunityFeedListingCard } from "@/lib/opportunities/listing-row-to-feed-card";

export const FEED_SHOWCASE_SELECT =
  "rank, listing_id, verified, score, engine_score, discount_pct, valuation_mid, roi_gross, rent_est, rent_confidence, comparables_count, data_confidence, score_version, needs_review, title, price, sqm, city, postal_code, source_portal, source_url, thumbnail_url, bedrooms, bathrooms, scraped_at, property_kind, price_drop_pct, price_previous, lng, lat";

export type FeedShowcaseRow = {
  rank: number;
  listing_id: string;
  verified: boolean;
  score: number | null;
  engine_score: number | null;
  discount_pct: number | null;
  valuation_mid: number | null;
  roi_gross: number | null;
  rent_est: number | null;
  rent_confidence: string | null;
  comparables_count: number | null;
  data_confidence: string | null;
  score_version: string | null;
  needs_review: boolean | null;
  title: string | null;
  price: number;
  sqm: number | null;
  city: string | null;
  postal_code: string | null;
  source_portal: string | null;
  source_url: string | null;
  thumbnail_url: string | null;
  bedrooms: number | null;
  bathrooms: number | null;
  scraped_at: string | null;
  property_kind: string | null;
  price_drop_pct: number | null;
  price_previous: number | null;
  lng: number | null;
  lat: number | null;
};

export const FEED_CACHE_CONTROL_PUBLIC = CDN_PUBLIC_MEDIUM;
export const FEED_CACHE_CONTROL_PRIVATE = CDN_PAID_PRIVATE;

/** Fila precalculada → tarjeta de escaparate (sin recomputar renta/ROI). */
export function feedShowcaseRowToCard(
  row: FeedShowcaseRow,
  priceOverride?: number
): OpportunityFeedListingCard {
  const price =
    priceOverride != null && Number.isFinite(Number(priceOverride))
      ? Number(priceOverride)
      : Number(row.price);
  const valuationMid = row.valuation_mid != null ? Number(row.valuation_mid) : null;
  const sqm = resolveListingSqm(row.sqm, row.title);
  const propertyKind = resolveListingPropertyKind(row.property_kind, row.title);
  const thumb = (row.thumbnail_url ?? "").trim() || null;
  const verified = Boolean(row.verified);
  const scoreVersion = row.score_version ?? (verified ? ACTIVE_ENGINE_VERSION : null);
  const engineScore =
    row.engine_score != null ? Number(row.engine_score) : row.score != null ? Number(row.score) : null;
  const score = row.score != null ? Number(row.score) : engineScore;
  const roi = displayRoiFromShowcaseRow(row);
  const rent = row.rent_est != null ? Number(row.rent_est) : null;

  return {
    id: String(row.listing_id),
    title: cleanListingTitle(row.title, propertyKind),
    city: row.city ?? null,
    postalCode: row.postal_code ?? null,
    price,
    sqm,
    bedrooms: row.bedrooms ?? null,
    bathrooms: row.bathrooms ?? null,
    sourcePortal: row.source_portal ?? null,
    sourceUrl: row.source_url ?? null,
    thumbnailUrl: thumb,
    thumbnail_url: thumb,
    scrapedAt: row.scraped_at ?? null,
    propertyKind,
    roi,
    rentEst: rent,
    rentConfidence: row.rent_confidence ?? null,
    discountPct:
      (valuationMid != null ? impliedDiscountFromValuation(price, valuationMid) : null) ??
      displayDiscountFromShowcaseRow(row) ??
      (row.discount_pct != null ? Number(row.discount_pct) : null),
    valuationMid,
    score,
    engineScore,
    scoreVersion,
    discountVerified: verified,
    needsReview: Boolean(row.needs_review),
    dataConfidence: row.data_confidence ?? null,
    engineV2: String(scoreVersion ?? "").startsWith("v2-"),
    computedAt: null,
    priceDropPct: row.price_drop_pct != null ? Number(row.price_drop_pct) : null,
    pricePrevious: row.price_previous != null ? Number(row.price_previous) : null,
    lng: row.lng != null ? Number(row.lng) : null,
    lat: row.lat != null ? Number(row.lat) : null,
  };
}
