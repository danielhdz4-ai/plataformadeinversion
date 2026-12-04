import {
  computeOpportunityMetrics,
  opportunityMetricsFromFeed,
  type OpportunityListingInput,
  type OpportunityMetrics,
} from "@/lib/listing/opportunity-metrics";
import {
  opportunityMetricsFromStored,
  type StoredOpportunityListing,
} from "@/lib/listing/opportunity-from-stored";
import type { ListingSummary } from "@/lib/listing/summary-types";

export type PersistedOpportunityFields = {
  opportunity_score?: number | null;
  opportunity_discount_pct?: number | null;
  opportunity_valuation_mid?: number | null;
  opportunity_computed_at?: string | null;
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

export function resolveOpportunityMetricsForUi(
  listing: OpportunityListingInput & PersistedOpportunityFields & Partial<StoredOpportunityListing>,
  summary?: ListingSummary | null,
  opts?: {
    displayRoi?: number | null;
    engineV2?: boolean;
    discountVerified?: boolean;
    needsReview?: boolean;
    dataConfidence?: string | null;
  }
): OpportunityMetrics {
  const displayRoi =
    opts?.displayRoi ?? summary?.roi.grossRoiPct ?? listing.roi ?? null;

  if (summary?.opportunity && hasPersistedOpportunityMetrics(listing)) {
    const score = capOpportunityScoreForDisplay(
      summary.opportunity.opportunityScore,
      displayRoi
    );
    return { ...summary.opportunity, opportunityScore: score };
  }

  if (hasPersistedOpportunityMetrics(listing)) {
    const base = opportunityMetricsFromStored(listing as StoredOpportunityListing);
    const score = capOpportunityScoreForDisplay(base.opportunityScore, displayRoi);
    return {
      ...base,
      opportunityScore: score,
      engineV2: opts?.engineV2,
      discountVerified: opts?.discountVerified,
      needsReview: opts?.needsReview,
      dataConfidence: opts?.dataConfidence ?? null,
    };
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
    return { ...fromFeed, opportunityScore: score };
  }

  const live = computeOpportunityMetrics(
    { ...listing, roi: displayRoi },
    summary
  );
  const score = capOpportunityScoreForDisplay(live.opportunityScore, displayRoi);
  return { ...live, opportunityScore: score };
}