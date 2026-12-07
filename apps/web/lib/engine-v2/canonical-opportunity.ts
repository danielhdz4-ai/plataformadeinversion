import { applyV2FeedPolicy, type FeedCard } from "@/lib/engine-v2/feed-ranking";
import { isEngineV2Active } from "@/lib/engine-v2/constants";
import type { ListingAnalysisRow } from "@/lib/engine-v2/load-analysis-map";
import { computeInvestmentPerspective } from "@/lib/listing/investment-perspective";
import { opportunityMetricsFromFeed } from "@/lib/listing/opportunity-metrics";
import type { ListingSummary } from "@/lib/listing/summary-types";
import {
  listingRowToFeedCard,
  type ListingRowForFeedCard,
} from "@/lib/opportunities/listing-row-to-feed-card";

export function canonicalFeedCard(
  row: ListingRowForFeedCard,
  analysis?: ListingAnalysisRow
): FeedCard | null {
  const base = listingRowToFeedCard(row);
  if (!isEngineV2Active()) return base;
  return applyV2FeedPolicy(base, analysis);
}

/** Métricas de oportunidad idénticas a las del escaparate tras G2/G3. */
export function opportunityMetricsFromCanonicalCard(
  card: FeedCard | null,
  ctx: {
    title?: string | null;
    sourcePortal?: string | null;
    sourceUrl?: string | null;
    scrapedAt?: string | null;
    sqm?: number | null;
    roi?: number | null;
    rentConfidence?: string | null;
    priceDropPct?: number | null;
  }
) {
  if (!card) return null;
  return opportunityMetricsFromFeed({
    price: card.price,
    sqm: ctx.sqm,
    roi: ctx.roi ?? card.roi,
    title: ctx.title,
    sourcePortal: ctx.sourcePortal,
    sourceUrl: ctx.sourceUrl,
    scrapedAt: ctx.scrapedAt,
    rentConfidence: ctx.rentConfidence,
    opportunityScore: card.score,
    discountPct: card.discountPct,
    valuationMid: card.valuationMid,
    priceDropPct: ctx.priceDropPct,
    engineV2: Boolean(card.scoreVersion),
    discountVerified: card.discountVerified,
    needsReview: card.needsReview,
    dataConfidence: card.dataConfidence,
  });
}

export function applyCanonicalOpportunityToSummary(
  summary: ListingSummary,
  row: ListingRowForFeedCard,
  analysis?: ListingAnalysisRow
): ListingSummary {
  const card = canonicalFeedCard(row, analysis);
  const opp = opportunityMetricsFromCanonicalCard(card, {
    title: row.title,
    sourcePortal: row.source_portal,
    sourceUrl: row.source_url,
    scrapedAt: row.scraped_at,
    sqm: summary.sqm,
    roi: summary.roi.grossRoiPct,
    rentConfidence: summary.roi.rentConfidence,
    priceDropPct: summary.priceDrop?.pct ?? null,
  });
  if (!opp) return summary;
  const merged: ListingSummary = {
    ...summary,
    opportunity: { ...summary.opportunity, ...opp },
  };
  return {
    ...merged,
    investmentPerspective: computeInvestmentPerspective(merged, summary.roi.purchasePrice),
  };
}