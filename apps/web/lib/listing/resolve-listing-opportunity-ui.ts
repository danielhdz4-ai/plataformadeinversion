import { resolveListingSqm } from "@/lib/listing/resolve-sqm";
import { resolveOpportunityMetricsForUi } from "@/lib/listing/resolve-opportunity-metrics";
import type { OpportunityMetrics } from "@/lib/listing/opportunity-metrics";
import type { ListingSummary } from "@/lib/listing/summary-types";

export type FeedOpportunityHints = {
  feedOpportunityScore?: number | null;
  feedDiscountPct?: number | null;
  feedValuationMid?: number | null;
  feedEngineV2?: boolean;
  feedDiscountVerified?: boolean;
  feedNeedsReview?: boolean;
  feedDataConfidence?: string | null;
};

export function resolveListingOpportunityForUi(input: {
  price: number;
  sqm?: number | null;
  title?: string | null;
  sourcePortal?: string | null;
  sourceUrl?: string | null;
  scrapedAt?: string | null;
  rentConfidence?: string | null;
  displayRoi: number | null;
  summary?: ListingSummary | null;
  feed?: FeedOpportunityHints | null;
}): OpportunityMetrics {
  const sqm = resolveListingSqm(input.sqm ?? null, input.title ?? null);
  const feed = input.feed;
  const useFeed =
    !input.summary?.opportunity?.engineV2 &&
    (Boolean(feed?.feedEngineV2) ||
      feed?.feedOpportunityScore != null ||
      feed?.feedDiscountPct != null);

  return resolveOpportunityMetricsForUi(
    {
      price: input.price,
      sqm,
      roi: input.displayRoi,
      sourcePortal: input.sourcePortal,
      title: input.title,
      sourceUrl: input.sourceUrl,
      scrapedAt: input.scrapedAt,
      rentConfidence: input.rentConfidence ?? input.summary?.roi.rentConfidence ?? null,
      opportunity_score: useFeed
        ? (feed?.feedOpportunityScore ?? null)
        : (input.summary?.opportunity?.opportunityScore ?? feed?.feedOpportunityScore ?? null),
      opportunity_discount_pct: useFeed
        ? (feed?.feedDiscountPct ?? null)
        : (input.summary?.opportunity?.discountPct ?? feed?.feedDiscountPct ?? null),
      opportunity_valuation_mid: useFeed
        ? (feed?.feedValuationMid ?? null)
        : (input.summary?.opportunity?.valuationMid ?? feed?.feedValuationMid ?? null),
      opportunity_computed_at: useFeed
        ? "feed"
        : input.summary?.opportunity?.opportunityScore != null ||
            input.summary?.opportunity?.discountPct != null
          ? "summary"
          : null,
    },
    input.summary,
    {
      displayRoi: input.displayRoi,
      engineV2: feed?.feedEngineV2 ?? input.summary?.opportunity?.engineV2,
      discountVerified: feed?.feedDiscountVerified ?? input.summary?.opportunity?.discountVerified,
      needsReview: feed?.feedNeedsReview ?? input.summary?.opportunity?.needsReview,
      dataConfidence: feed?.feedDataConfidence ?? input.summary?.opportunity?.dataConfidence ?? null,
    }
  );
}