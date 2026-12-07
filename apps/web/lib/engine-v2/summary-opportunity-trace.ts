import {
  applyCanonicalOpportunityToSummary,
  canonicalFeedCard,
  listingRowHasPublishedV2Opportunity,
  opportunityStubFromPublishedListingsRow,
  shouldApplyPublishedOpportunityPolicy,
} from "@/lib/engine-v2/canonical-opportunity";
import type { ListingAnalysisRow } from "@/lib/engine-v2/load-analysis-map";
import {
  isPublishedEngineVersion,
  type PublishedOpportunityColumns,
} from "@/lib/engine-v2/load-published-listing-opportunity";
import { isEngineV2Active } from "@/lib/engine-v2/constants";
import { listingRowForFeedFromDb } from "@/lib/opportunities/listing-row-to-feed-card";
import type { ListingSummary } from "@/lib/listing/summary-types";

export type SummaryOpportunityTrace = {
  listingId: string;
  readFromUserClient: PublishedOpportunityColumns | null;
  readFromAdmin: PublishedOpportunityColumns | null;
  engineV2Active: boolean;
  publishedVersionMatch: boolean;
  shouldApplyPolicy: boolean;
  branchBeforeCanonical: "published_stub" | "legacy_opportunity_in_summary" | "unknown";
  analysisPresent: boolean;
  feedCardAfterPolicy: {
    score: number | null;
    discountPct: number | null;
    discountVerified: boolean;
    scoreVersion: string | null;
  } | null;
  canonicalApplied: boolean;
  skipReason?: string;
  finalOpportunity: {
    opportunityScore: number | null;
    discountPct: number | null;
    discountVerified: boolean;
    engineV2: boolean;
  };
};

export function traceSummaryOpportunity(params: {
  listing: Record<string, unknown>;
  adminOverlay?: PublishedOpportunityColumns | null;
  summaryBeforeCanonical: ListingSummary;
  analysis?: ListingAnalysisRow;
}): SummaryOpportunityTrace {
  const userRead: PublishedOpportunityColumns = {
    id: String(params.listing.id),
    opportunity_score:
      params.listing.opportunity_score != null ? Number(params.listing.opportunity_score) : null,
    opportunity_discount_pct:
      params.listing.opportunity_discount_pct != null
        ? Number(params.listing.opportunity_discount_pct)
        : null,
    opportunity_valuation_mid:
      params.listing.opportunity_valuation_mid != null
        ? Number(params.listing.opportunity_valuation_mid)
        : null,
    opportunity_computed_at: (params.listing.opportunity_computed_at as string | null) ?? null,
    opportunity_engine_version:
      (params.listing.opportunity_engine_version as string | null) ?? null,
    opportunity_discount_verified:
      (params.listing.opportunity_discount_verified as boolean | null) ?? null,
    opportunity_needs_review: (params.listing.opportunity_needs_review as boolean | null) ?? null,
    opportunity_data_confidence:
      (params.listing.opportunity_data_confidence as string | null) ?? null,
    is_opportunity: (params.listing.is_opportunity as boolean | null) ?? null,
  };

  const mergedRow = params.adminOverlay
    ? { ...params.listing, ...params.adminOverlay }
    : params.listing;
  const feedRow = listingRowForFeedFromDb(mergedRow as Record<string, unknown>);
  const stub = opportunityStubFromPublishedListingsRow(feedRow, {
    roi: params.summaryBeforeCanonical.roi.grossRoiPct,
    rentConfidence: params.summaryBeforeCanonical.roi.rentConfidence,
    priceDropPct: params.summaryBeforeCanonical.priceDrop?.pct ?? null,
  });

  const branchBeforeCanonical = stub
    ? "published_stub"
    : params.summaryBeforeCanonical.opportunity
      ? "legacy_opportunity_in_summary"
      : "unknown";

  const shouldPolicy = shouldApplyPublishedOpportunityPolicy(feedRow);
  const card = shouldPolicy ? canonicalFeedCard(feedRow, params.analysis) : null;

  let canonicalApplied = false;
  let skipReason: string | undefined;
  let finalSummary = params.summaryBeforeCanonical;

  if (!shouldPolicy) {
    skipReason = "shouldApplyPublishedOpportunityPolicy=false";
  } else if (!card) {
    skipReason = "applyV2FeedPolicy_returned_null";
  } else {
    finalSummary = applyCanonicalOpportunityToSummary(
      params.summaryBeforeCanonical,
      feedRow,
      params.analysis
    );
    canonicalApplied = true;
  }

  const opp = finalSummary.opportunity;

  const trace: SummaryOpportunityTrace = {
    listingId: String(params.listing.id),
    readFromUserClient: userRead,
    readFromAdmin: params.adminOverlay ?? null,
    engineV2Active: isEngineV2Active(),
    publishedVersionMatch:
      listingRowHasPublishedV2Opportunity(feedRow) ||
      isPublishedEngineVersion(feedRow.opportunity_engine_version as string | null),
    shouldApplyPolicy: shouldPolicy,
    branchBeforeCanonical,
    analysisPresent: Boolean(params.analysis),
    feedCardAfterPolicy: card
      ? {
          score: card.score,
          discountPct: card.discountPct,
          discountVerified: Boolean(card.discountVerified),
          scoreVersion: card.scoreVersion ?? null,
        }
      : null,
    canonicalApplied,
    skipReason,
    finalOpportunity: {
      opportunityScore: opp.opportunityScore ?? null,
      discountPct: opp.discountPct ?? null,
      discountVerified: Boolean(opp.discountVerified),
      engineV2: Boolean(opp.engineV2),
    },
  };

  console.info("[summary-opportunity-trace]", JSON.stringify(trace));
  return trace;
}