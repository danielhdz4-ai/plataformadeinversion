import {
  applyV2FeedPolicy,
  cardHasSyncedEngineV2,
  type FeedCard,
} from "@/lib/engine-v2/feed-ranking";
import { ACTIVE_ENGINE_VERSION, isEngineV2Active } from "@/lib/engine-v2/constants";
import type { ListingAnalysisRow } from "@/lib/engine-v2/load-analysis-map";
import { computeInvestmentPerspective } from "@/lib/listing/investment-perspective";
import {
  opportunityMetricsFromFeed,
  type OpportunityMetrics,
} from "@/lib/listing/opportunity-metrics";
import type { ListingSummary } from "@/lib/listing/summary-types";
import {
  isPublishedEngineVersion,
} from "@/lib/engine-v2/load-published-listing-opportunity";
import {
  listingRowToFeedCard,
  type ListingRowForFeedCard,
} from "@/lib/opportunities/listing-row-to-feed-card";

/** Fila ya publicada por `sync-engine-v2-to-listings` (0.4.2 en columnas `listings`). */
export function listingRowHasPublishedV2Opportunity(row: {
  opportunity_engine_version?: string | null;
}): boolean {
  return isPublishedEngineVersion(row.opportunity_engine_version);
}

export function shouldApplyPublishedOpportunityPolicy(row: ListingRowForFeedCard): boolean {
  const base = listingRowToFeedCard(row);
  return listingRowHasPublishedV2Opportunity(row) || cardHasSyncedEngineV2(base) || isEngineV2Active();
}

export function canonicalFeedCard(
  row: ListingRowForFeedCard,
  analysis?: ListingAnalysisRow
): FeedCard | null {
  const base = listingRowToFeedCard(row);
  if (!shouldApplyPublishedOpportunityPolicy(row)) return base;
  return applyV2FeedPolicy(base, analysis);
}

/** Métricas de oportunidad idénticas a las del escaparate tras G2/G3. */
/** Lee columnas `listings` (sin recalcular notarial) — base antes del overlay G2. */
export function opportunityStubFromPublishedListingsRow(
  row: ListingRowForFeedCard,
  ctx: {
    roi?: number | null;
    rentConfidence?: string | null;
    priceDropPct?: number | null;
  } = {}
): OpportunityMetrics | null {
  if (!listingRowHasPublishedV2Opportunity(row)) return null;
  return opportunityMetricsFromFeed({
    price: Number(row.price),
    sqm: row.sqm,
    roi: ctx.roi ?? null,
    title: row.title,
    sourcePortal: row.source_portal,
    sourceUrl: row.source_url,
    scrapedAt: row.scraped_at,
    rentConfidence: ctx.rentConfidence ?? null,
    opportunityScore:
      row.opportunity_score != null ? Number(row.opportunity_score) : null,
    discountPct:
      row.opportunity_discount_pct != null ? Number(row.opportunity_discount_pct) : null,
    valuationMid:
      row.opportunity_valuation_mid != null ? Number(row.opportunity_valuation_mid) : null,
    priceDropPct: ctx.priceDropPct ?? null,
    engineV2: true,
    discountVerified: Boolean(row.opportunity_discount_verified),
    needsReview: Boolean(row.opportunity_needs_review),
    dataConfidence: row.opportunity_data_confidence ?? null,
  });
}

export function feedOpportunityTriple(
  row: ListingRowForFeedCard,
  analysis?: ListingAnalysisRow
): {
  feedCard: FeedCard | null;
  summaryOpportunity: OpportunityMetrics | null;
} {
  const feedCard = canonicalFeedCard(row, analysis);
  const summaryOpportunity = opportunityMetricsFromCanonicalCard(feedCard, {
    title: row.title,
    sourcePortal: row.source_portal,
    sourceUrl: row.source_url,
    scrapedAt: row.scraped_at,
    sqm: row.sqm,
  });
  return { feedCard, summaryOpportunity };
}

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
  if (!shouldApplyPublishedOpportunityPolicy(row)) return summary;
  const card = canonicalFeedCard(row, analysis);
  const baseCard = listingRowToFeedCard(row);
  const displayRoi = card?.roi ?? baseCard.roi ?? summary.roi.grossRoiPct;
  const displayRent = card?.rentEst ?? baseCard.rentEst ?? summary.roi.rentEstMonthly;
  const opp = opportunityMetricsFromCanonicalCard(card, {
    title: row.title,
    sourcePortal: row.source_portal,
    sourceUrl: row.source_url,
    scrapedAt: row.scraped_at,
    sqm: summary.sqm,
    roi: displayRoi,
    rentConfidence: summary.roi.rentConfidence,
    priceDropPct: summary.priceDrop?.pct ?? null,
  });
  if (!opp) return summary;
  const merged: ListingSummary = {
    ...summary,
    roi: {
      ...summary.roi,
      grossRoiPct: displayRoi ?? summary.roi.grossRoiPct,
      rentEstMonthly: displayRent ?? summary.roi.rentEstMonthly,
    },
    opportunity: { ...summary.opportunity, ...opp },
  };
  return {
    ...merged,
    investmentPerspective: computeInvestmentPerspective(merged, summary.roi.purchasePrice),
  };
}