import {
  cleanListingTitle,
  resolveListingPropertyKind,
} from "@/lib/listing/display-title";
import { resolveUnifiedRentAndGrossRoi } from "@/lib/listing/unified-rent-roi";
import { grossRoiForDisplay } from "@/lib/listing/display-roi";
import { resolveListingSqm } from "@/lib/listing/resolve-sqm";
import { impliedDiscountFromValuation } from "@/lib/listing/showcase-surface-policy";
import type { FeedCard } from "@/lib/engine-v2/feed-ranking";

type Inv = {
  rent_est: number | null;
  roi_gross: number | null;
  rent_confidence: string | null;
  comparables_count: number;
};

/** Fila de `listings` tal como viene del SELECT de feed/summary. */
export function listingRowForFeedFromDb(
  listing: Record<string, unknown>
): ListingRowForFeedCard {
  const inv = (() => {
    const raw = listing.listing_investment;
    if (Array.isArray(raw)) return raw[0] ?? null;
    return raw ?? null;
  })();
  return {
    id: String(listing.id),
    price: Number(listing.price),
    sqm: listing.sqm != null ? Number(listing.sqm) : null,
    title: listing.title as string | null,
    city: listing.city as string | null,
    postal_code: listing.postal_code as string | null,
    property_kind: listing.property_kind as string | null,
    source_portal: listing.source_portal as string | null,
    source_url: listing.source_url as string | null,
    scraped_at: listing.scraped_at as string | null,
    opportunity_score:
      listing.opportunity_score != null ? Number(listing.opportunity_score) : null,
    opportunity_discount_pct:
      listing.opportunity_discount_pct != null ? Number(listing.opportunity_discount_pct) : null,
    opportunity_valuation_mid:
      listing.opportunity_valuation_mid != null ? Number(listing.opportunity_valuation_mid) : null,
    opportunity_computed_at: listing.opportunity_computed_at as string | null,
    opportunity_engine_version: listing.opportunity_engine_version as string | null,
    opportunity_discount_verified: listing.opportunity_discount_verified as boolean | null,
    opportunity_needs_review: listing.opportunity_needs_review as boolean | null,
    opportunity_data_confidence: listing.opportunity_data_confidence as string | null,
    price_drop_pct: listing.price_drop_pct != null ? Number(listing.price_drop_pct) : null,
    price_previous: listing.price_previous != null ? Number(listing.price_previous) : null,
    listing_investment: inv as ListingRowForFeedCard["listing_investment"],
  };
}

export type ListingRowForFeedCard = {
  id: string;
  title?: string | null;
  price: number;
  sqm?: number | null;
  city?: string | null;
  postal_code?: string | null;
  property_kind?: string | null;
  source_portal?: string | null;
  source_url?: string | null;
  thumbnail_url?: string | null;
  bedrooms?: number | null;
  bathrooms?: number | null;
  scraped_at?: string | null;
  opportunity_score?: number | null;
  opportunity_discount_pct?: number | null;
  opportunity_valuation_mid?: number | null;
  opportunity_computed_at?: string | null;
  opportunity_engine_version?: string | null;
  opportunity_discount_verified?: boolean | null;
  opportunity_needs_review?: boolean | null;
  opportunity_data_confidence?: string | null;
  price_drop_pct?: number | null;
  price_previous?: number | null;
  listing_investment?: Inv | Inv[] | null;
};

function invRow(raw: unknown): Inv | null {
  if (Array.isArray(raw)) return (raw[0] as Inv) ?? null;
  return (raw as Inv) ?? null;
}

export type OpportunityFeedListingCard = FeedCard & {
  title: string;
  city: string | null;
  postalCode: string | null;
  sqm: number | null;
  bedrooms: number | null;
  bathrooms: number | null;
  sourcePortal: string | null;
  sourceUrl: string | null;
  thumbnailUrl: string | null;
  thumbnail_url?: string | null;
  scrapedAt: string | null;
  propertyKind: string | null;
  rentEst: number | null;
  engineV2: boolean;
  computedAt: string | null;
  priceDropPct: number | null;
  pricePrevious: number | null;
  lng?: number | null;
  lat?: number | null;
};

/** Misma tarjeta base que el GET /api/opportunities antes de applyV2FeedPolicy. */
export function listingRowToFeedCard(r: ListingRowForFeedCard): OpportunityFeedListingCard {
  const inv = invRow(r.listing_investment);
  const price = Number(r.price);
  const sqm = resolveListingSqm(r.sqm as number | null, r.title as string | null);
  const unified = resolveUnifiedRentAndGrossRoi({
    price,
    sqm,
    storedRent: inv?.rent_est ?? null,
    storedRoiGross: inv?.roi_gross ?? null,
  });
  const rent = unified?.rentMonthly ?? null;
  const roi = grossRoiForDisplay(unified?.grossRoiPct ?? null, inv?.rent_confidence, inv?.comparables_count, {
    salePrice: price,
    rentEstMonthly: rent,
  });
  const valuationMid =
    r.opportunity_valuation_mid != null ? Number(r.opportunity_valuation_mid) : null;
  const storedDiscount =
    r.opportunity_discount_pct != null ? Number(r.opportunity_discount_pct) : null;
  const discount =
    valuationMid != null
      ? impliedDiscountFromValuation(price, valuationMid) ?? storedDiscount
      : storedDiscount;
  const storedScore = r.opportunity_score != null ? Number(r.opportunity_score) : null;
  const propertyKind = resolveListingPropertyKind(
    r.property_kind as string | null,
    r.title as string | null
  );

  return {
    id: r.id,
    title: cleanListingTitle(r.title as string, propertyKind),
    city: r.city as string | null,
    postalCode: r.postal_code as string | null,
    price,
    sqm,
    bedrooms: r.bedrooms as number | null,
    bathrooms: r.bathrooms as number | null,
    sourcePortal: r.source_portal as string | null,
    sourceUrl: r.source_url as string | null,
    thumbnailUrl: r.thumbnail_url as string | null,
    thumbnail_url: r.thumbnail_url as string | null,
    scrapedAt: r.scraped_at as string | null,
    propertyKind,
    roi,
    rentEst: rent,
    rentConfidence: inv?.rent_confidence ?? null,
    discountPct: discount,
    valuationMid,
    score: storedScore,
    engineScore: storedScore,
    scoreVersion: (r.opportunity_engine_version as string | null) ?? null,
    discountVerified: Boolean(r.opportunity_discount_verified),
    needsReview: Boolean(r.opportunity_needs_review),
    dataConfidence: (r.opportunity_data_confidence as string | null) ?? null,
    engineV2: String(r.opportunity_engine_version ?? "").startsWith("v2-"),
    computedAt: (r.opportunity_computed_at as string | null) ?? null,
    priceDropPct: r.price_drop_pct != null ? Number(r.price_drop_pct) : null,
    pricePrevious: r.price_previous != null ? Number(r.price_previous) : null,
  };
}