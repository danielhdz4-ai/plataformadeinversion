import {
  computeOpportunityMetrics,
  opportunityMetricsFromFeed,
  type OpportunityListingInput,
  type OpportunityMetrics,
} from "@/lib/listing/opportunity-metrics";
import {
  resolveListingMetrics,
  type ListingMetrics,
} from "@/lib/listing/resolve-listing-metrics";
import { classifySellerKind } from "@/lib/listing/seller-kind";

export { resolveListingMetrics, type ListingMetrics } from "@/lib/listing/resolve-listing-metrics";
import {
  opportunityMetricsFromStored,
  type StoredOpportunityListing,
} from "@/lib/listing/opportunity-from-stored";
import type { ListingSummary } from "@/lib/listing/summary-types";
import { displayDiscountFromValuationMid } from "@/lib/listing/showcase-surface-policy";

export type PersistedOpportunityFields = {
  opportunity_score?: number | null;
  opportunity_discount_pct?: number | null;
  opportunity_valuation_mid?: number | null;
  opportunity_computed_at?: string | null;
  opportunity_engine_version?: string | null;
  opportunity_discount_verified?: boolean | null;
  opportunity_needs_review?: boolean | null;
  opportunity_data_confidence?: string | null;
  /** Motor v2 / job `sync-listing-opportunities` */
  is_opportunity?: boolean | null;
};

/** Hay cifras persistidas por el job diario — la UI no debe recomputar score/descuento. */
export function hasPersistedOpportunityMetrics(
  row: PersistedOpportunityFields | null | undefined
): boolean {
  if (!row) return false;
  return (
    row.opportunity_computed_at != null ||
    row.opportunity_score != null ||
    row.opportunity_discount_pct != null
  );
}

/** Score alto sin ROI defendible no se muestra (regla prompt-12 / B1). */
export function capOpportunityScoreForDisplay(
  score: number | null | undefined,
  displayRoiPct: number | null | undefined
): number | null {
  if (score == null) return null;
  if (score >= 85 && (displayRoiPct == null || displayRoiPct <= 0)) return null;
  return score;
}

function withCanonicalDisplayDiscount(
  metrics: OpportunityMetrics,
  price: number
): OpportunityMetrics {
  const discountPct = displayDiscountFromValuationMid(price, metrics.valuationMid, metrics.discountPct);
  return discountPct === metrics.discountPct ? metrics : { ...metrics, discountPct };
}

function listingMetricsToOpportunity(
  m: ListingMetrics,
  listing: OpportunityListingInput & PersistedOpportunityFields,
  summary?: ListingSummary | null
): OpportunityMetrics {
  const displayRoi = m.roiGrossPct;
  const score = capOpportunityScoreForDisplay(m.score, displayRoi);
  return withCanonicalDisplayDiscount(
    {
    sellerKind: classifySellerKind(listing),
    valuationMid: m.valuationMid,
    valuationLow: m.valuationLow,
    valuationHigh: m.valuationHigh,
    discountPct: m.discountPct,
    opportunityScore: score,
    valuationConfidence: summary?.opportunity?.valuationConfidence ?? "medium",
    scrapedAgeDays: summary?.opportunity?.scrapedAgeDays ?? null,
    priceDropPct: listing.priceDropPct ?? summary?.priceDrop?.pct ?? null,
    engineV2: m.engineV2,
    discountVerified: m.discountVerified,
    needsReview: summary?.opportunity?.needsReview ?? Boolean(listing.opportunity_needs_review),
    dataConfidence: summary?.opportunity?.dataConfidence ?? listing.opportunity_data_confidence ?? null,
  },
    listing.price
  );
}

export function resolveOpportunityMetricsForUi(
  listing: OpportunityListingInput & PersistedOpportunityFields & Partial<StoredOpportunityListing>,
  summary?: ListingSummary | null,
  opts?: {
    displayRoi?: number | null;
    engineV2?: boolean;
    discountVerified?: boolean;
    needsReview?: boolean;
    dataConfidence?: string | null;
    /** Evita reentrada desde buildListingSummary → getListingPublicViewForFicha. */
    _inSummaryBuild?: boolean;
  }
): OpportunityMetrics {
  const displayRoi =
    opts?.displayRoi ?? summary?.roi.grossRoiPct ?? listing.roi ?? null;

  const feedPrecomputed = listing.opportunity_computed_at === "feed";

  if (!opts?._inSummaryBuild && summary == null) {
    const fromCanonical = resolveListingMetrics({
      listing: listing as Record<string, unknown>,
    });
    if (fromCanonical && (fromCanonical.engineV2 || fromCanonical.discountVerified)) {
      return listingMetricsToOpportunity(fromCanonical, listing, summary);
    }
  }

  if (summary?.opportunity?.engineV2) {
    const score = capOpportunityScoreForDisplay(
      summary.opportunity.opportunityScore,
      displayRoi
    );
    return withCanonicalDisplayDiscount(
      { ...summary.opportunity, opportunityScore: score },
      listing.price
    );
  }

  if (feedPrecomputed) {
    const fromFeed = opportunityMetricsFromFeed({
      price: listing.price,
      sqm: listing.sqm,
      roi: displayRoi,
      sourcePortal: listing.sourcePortal,
      title: listing.title,
      sourceUrl: listing.sourceUrl,
      scrapedAt: listing.scrapedAt,
      rentConfidence: listing.rentConfidence ?? summary?.roi.rentConfidence ?? null,
      opportunityScore: listing.opportunity_score ?? null,
      discountPct: listing.opportunity_discount_pct ?? null,
      valuationMid: listing.opportunity_valuation_mid ?? null,
      priceDropPct: listing.priceDropPct ?? summary?.priceDrop?.pct ?? null,
      engineV2: opts?.engineV2,
      discountVerified: opts?.discountVerified,
      needsReview: opts?.needsReview,
      dataConfidence: opts?.dataConfidence ?? null,
    });
    if (fromFeed) {
      const score = capOpportunityScoreForDisplay(fromFeed.opportunityScore, displayRoi);
      return withCanonicalDisplayDiscount({ ...fromFeed, opportunityScore: score }, listing.price);
    }
  }

  if (
    summary?.opportunity &&
    hasPersistedOpportunityMetrics(listing) &&
    !feedPrecomputed
  ) {
    const score = capOpportunityScoreForDisplay(
      summary.opportunity.opportunityScore,
      displayRoi
    );
    return withCanonicalDisplayDiscount(
      { ...summary.opportunity, opportunityScore: score },
      listing.price
    );
  }

  if (hasPersistedOpportunityMetrics(listing) && !feedPrecomputed) {
    const base = opportunityMetricsFromStored(listing as StoredOpportunityListing);
    const score = capOpportunityScoreForDisplay(base.opportunityScore, displayRoi);
    const engineV2 =
      opts?.engineV2 ??
      String(listing.opportunity_engine_version ?? "").startsWith("v2-");
    return withCanonicalDisplayDiscount(
      {
      ...base,
      opportunityScore: score,
      engineV2,
      discountVerified:
        opts?.discountVerified ?? Boolean(listing.opportunity_discount_verified),
      needsReview: opts?.needsReview ?? Boolean(listing.opportunity_needs_review),
      dataConfidence: opts?.dataConfidence ?? listing.opportunity_data_confidence ?? null,
    },
      listing.price
    );
  }

  const fromFeed = opportunityMetricsFromFeed({
    price: listing.price,
    sqm: listing.sqm,
    roi: displayRoi,
    sourcePortal: listing.sourcePortal,
    title: listing.title,
    sourceUrl: listing.sourceUrl,
    scrapedAt: listing.scrapedAt,
    rentConfidence: listing.rentConfidence ?? summary?.roi.rentConfidence ?? null,
    opportunityScore: listing.opportunity_score ?? null,
    discountPct: listing.opportunity_discount_pct ?? null,
    valuationMid: listing.opportunity_valuation_mid ?? null,
    priceDropPct: listing.priceDropPct ?? summary?.priceDrop?.pct ?? null,
    engineV2: opts?.engineV2,
    discountVerified: opts?.discountVerified,
    needsReview: opts?.needsReview,
    dataConfidence: opts?.dataConfidence ?? null,
  });
  if (fromFeed) {
    const score = capOpportunityScoreForDisplay(fromFeed.opportunityScore, displayRoi);
    return withCanonicalDisplayDiscount({ ...fromFeed, opportunityScore: score }, listing.price);
  }

  const live = computeOpportunityMetrics(
    { ...listing, roi: displayRoi },
    summary
  );
  const score = capOpportunityScoreForDisplay(live.opportunityScore, displayRoi);
  return withCanonicalDisplayDiscount({ ...live, opportunityScore: score }, listing.price);
}