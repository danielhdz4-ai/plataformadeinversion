import {
  applyCanonicalOpportunityToSummary,
  feedOpportunityTriple,
  opportunityMetricsFromCanonicalCard,
} from "@/lib/engine-v2/canonical-opportunity";
import { applyAnalysisToCard, type ListingAnalysisRow } from "@/lib/engine-v2/load-analysis-map";
import { applyPublicFeedDisplayPolicy, type FeedCard } from "@/lib/engine-v2/feed-ranking";
import { buildListingSummary } from "@/lib/listing/build-summary";
import type { OpportunityMetrics } from "@/lib/listing/opportunity-metrics";
import { resolveListingOpportunityForUi } from "@/lib/listing/resolve-listing-opportunity-ui";
import { hasTrustworthyRentBasis } from "@/lib/listing/trustworthy-rent";
import {
  listingRowForFeedFromDb,
  listingRowToFeedCard,
  type OpportunityFeedListingCard,
} from "@/lib/opportunities/listing-row-to-feed-card";
import type { ListingSummary } from "@/lib/listing/summary-types";

function mergePolicyOntoFeedCard(
  full: OpportunityFeedListingCard,
  policy: FeedCard | null
): OpportunityFeedListingCard {
  if (!policy) return full;
  return {
    ...full,
    score: policy.score ?? full.score,
    roi: policy.roi ?? full.roi,
    discountPct: full.discountPct,
    valuationMid: full.valuationMid,
    rentConfidence: policy.rentConfidence ?? full.rentConfidence,
    scoreVersion: policy.scoreVersion ?? full.scoreVersion,
    discountVerified: policy.discountVerified ?? full.discountVerified,
    needsReview: policy.needsReview ?? full.needsReview,
    dataConfidence: policy.dataConfidence ?? full.dataConfidence,
    engineV2: policy.scoreVersion?.startsWith("v2-") ?? full.engineV2,
  };
}

function summaryListingRow(
  row: ReturnType<typeof listingRowForFeedFromDb>,
  listing: Record<string, unknown>
) {
  const inv = invFromListing(listing) as {
    rent_est: number | null;
    roi_gross: number | null;
    rent_confidence: string | null;
    comparables_count: number;
  } | null;
  const listingInvestment = inv
    ? {
        rent_est: inv.rent_est != null ? Number(inv.rent_est) : null,
        roi_gross: inv.roi_gross != null ? Number(inv.roi_gross) : null,
        rent_confidence: inv.rent_confidence ?? null,
        comparables_count: Number(inv.comparables_count ?? 0),
      }
    : null;
  return {
    id: row.id,
    price: Number(row.price),
    sqm: row.sqm ?? null,
    postal_code: row.postal_code ?? null,
    ccaa: (listing.ccaa as string | null) ?? null,
    source_portal: row.source_portal ?? null,
    title: row.title ?? null,
    property_kind: row.property_kind ?? null,
    source_url: row.source_url ?? null,
    scraped_at: row.scraped_at ?? null,
    listing_investment: listingInvestment,
    opportunity_score: row.opportunity_score,
    opportunity_discount_pct: row.opportunity_discount_pct,
    opportunity_valuation_mid: row.opportunity_valuation_mid,
    opportunity_computed_at: row.opportunity_computed_at,
    opportunity_engine_version: row.opportunity_engine_version,
    opportunity_discount_verified: row.opportunity_discount_verified,
    opportunity_needs_review: row.opportunity_needs_review,
    opportunity_data_confidence: row.opportunity_data_confidence,
  };
}

export type ListingPublicView = {
  id: string;
  card: OpportunityFeedListingCard;
  opportunity: OpportunityMetrics | null;
  roi: number | null;
  rentEst: number | null;
  score: number | null;
  discountPct: number | null;
  valuationMid: number | null;
  discountVerified: boolean;
  engineVersion: string | null;
  dataConfidence: string | null;
  summaryOpportunity: OpportunityMetrics | null;
};

function invFromListing(listing: Record<string, unknown>) {
  const raw = listing.listing_investment;
  if (Array.isArray(raw)) return raw[0] ?? null;
  return raw ?? null;
}

/** Renta real obligatoria para escaparate (misma regla que listable-feed). */
/** Renta/ROI visibles (misma fuente que escaparate) sin gate de comparables. */
export function publicRentRoiFromListingRecord(
  listing: Record<string, unknown>,
  analysis?: ListingAnalysisRow
): { roi: number | null; rentEst: number | null } {
  const view = getListingPublicViewFromRow(listing, analysis, {
    requireTrustworthyRent: false,
  });
  return { roi: view?.roi ?? null, rentEst: view?.rentEst ?? null };
}

export function listingRowPassesPublicRentGate(listing: Record<string, unknown>): boolean {
  const inv = invFromListing(listing) as {
    rent_est?: number | null;
    roi_gross?: number | null;
    rent_confidence?: string | null;
    comparables_count?: number | null;
  } | null;
  const price = Number(listing.price);
  if (!Number.isFinite(price)) return false;
  return hasTrustworthyRentBasis({
    price,
    rentEst: inv?.rent_est != null ? Number(inv.rent_est) : null,
    roiGross: inv?.roi_gross != null ? Number(inv.roi_gross) : null,
    rentConfidence: inv?.rent_confidence ?? null,
    comparablesCount: inv?.comparables_count ?? null,
  });
}

/**
 * Vista pública canónica: score, ROI, renta, descuento, valoración y verificado.
 * Usar en feed, ficha, modal, Inicio, Chollos y comparador (Bloque 1).
 */
export function getListingPublicViewFromRow(
  listing: Record<string, unknown>,
  analysis?: ListingAnalysisRow,
  opts?: { requireTrustworthyRent?: boolean }
): ListingPublicView | null {
  if (opts?.requireTrustworthyRent !== false && !listingRowPassesPublicRentGate(listing)) {
    return null;
  }
  const row = listingRowForFeedFromDb(listing);
  const full = listingRowToFeedCard(row);
  const { feedCard: rawCard, summaryOpportunity } = feedOpportunityTriple(row, analysis);
  const merged =
    analysis != null
      ? applyAnalysisToCard(full, analysis)
      : mergePolicyOntoFeedCard(full, rawCard);
    const card = applyPublicFeedDisplayPolicy(merged);
  // Paridad de ROI: el escaparate (feed_showcase.roi_gross) ya trae el ROI real de la
  // fila; listingRowToFeedCard lo redondea a 1 decimal (5.213 → 5.2) mientras la tarjeta
  // muestra 5.21. Si la fila lo trae, prevalece el valor publicado.
  const invStored = invFromListing(listing) as { roi_gross?: number | null } | null;
  if (invStored?.roi_gross != null && Number.isFinite(Number(invStored.roi_gross)) && card.roi != null) {
    const published = Number(invStored.roi_gross);
    card.roi = published;
    if (card.rentEst != null && card.rentEst > 0) {
      // Mantener coherencia rent×12/precio únicamente si difiere en redondeo (<0.02).
      const implied = Math.round(((card.rentEst * 12) / Number(listing.price)) * 10000) / 100;
      if (Math.abs(implied - published) > 0.02) card.roi = implied;
    }
  }
  return {
    id: row.id,
    card,
    opportunity: summaryOpportunity,
    roi: card.roi,
    rentEst: card.rentEst,
    score: card.score,
    discountPct: card.discountPct,
    valuationMid: card.valuationMid,
    discountVerified: Boolean(card.discountVerified),
    engineVersion: card.scoreVersion ?? null,
    dataConfidence: card.dataConfidence ?? null,
    summaryOpportunity,
  };
}

export function getListingPublicViewForFicha(
  listing: Record<string, unknown>,
  analysis?: ListingAnalysisRow,
  summaryCtx?: {
    comps?: Parameters<typeof buildListingSummary>[1];
    notary?: Parameters<typeof buildListingSummary>[2];
    official?: Parameters<typeof buildListingSummary>[3];
  }
): {
  view: ListingPublicView;
  summary: ListingSummary;
  fichaOpportunity: OpportunityMetrics;
} | null {
  const row = listingRowForFeedFromDb(listing);
  const view = getListingPublicViewFromRow(listing, analysis, { requireTrustworthyRent: false });
  const displayCard =
    view?.card ??
    applyPublicFeedDisplayPolicy(
      mergePolicyOntoFeedCard(
        listingRowToFeedCard(row),
        feedOpportunityTriple(row, analysis).feedCard
      )
    );

  const summary = applyCanonicalOpportunityToSummary(
    buildListingSummary(
      summaryListingRow(row, listing),
      summaryCtx?.comps ?? [],
      summaryCtx?.notary ?? null,
      summaryCtx?.official ?? []
    ),
    row,
    analysis
  );

  const inv = invFromListing(listing) as {
    rent_confidence?: string | null;
  } | null;

  const fichaOpportunity = resolveListingOpportunityForUi({
    price: Number(listing.price),
    sqm: row.sqm,
    title: row.title,
    sourcePortal: row.source_portal,
    sourceUrl: row.source_url,
    scrapedAt: row.scraped_at,
    rentConfidence: inv?.rent_confidence ?? null,
    displayRoi: displayCard.roi,
    summary,
    feed: {
      feedOpportunityScore: displayCard.score,
      feedDiscountPct: displayCard.discountPct,
      feedValuationMid: displayCard.valuationMid,
      feedEngineV2: displayCard.engineV2,
      feedDiscountVerified: displayCard.discountVerified,
      feedNeedsReview: displayCard.needsReview,
      feedDataConfidence: displayCard.dataConfidence,
    },
  });

  const mergedView: ListingPublicView = {
    id: row.id,
    card: displayCard,
    opportunity: opportunityMetricsFromCanonicalCard(displayCard, {
      title: row.title,
      sourcePortal: row.source_portal,
      sourceUrl: row.source_url,
      scrapedAt: row.scraped_at,
      sqm: row.sqm,
      roi: displayCard.roi,
      rentConfidence: inv?.rent_confidence ?? null,
    }),
    roi: displayCard.roi,
    rentEst: displayCard.rentEst,
    score: displayCard.score,
    discountPct: displayCard.discountPct,
    valuationMid: displayCard.valuationMid,
    discountVerified: Boolean(displayCard.discountVerified),
    engineVersion: displayCard.scoreVersion ?? null,
    dataConfidence: displayCard.dataConfidence ?? null,
    summaryOpportunity: view?.summaryOpportunity ?? null,
  };

  const summarySynced = syncSummaryRentRoiFromPublicCard(
    { ...summary, opportunity: fichaOpportunity },
    { roi: displayCard.roi, rentEst: displayCard.rentEst }
  );

  return { view: mergedView, summary: summarySynced, fichaOpportunity };
}

/** Una sola fuente de score/descuento para ficha, modal y POST summary. */
export function syncSummaryOpportunityFromPublicView(
  listing: Record<string, unknown>,
  summary: ListingSummary,
  analysis?: ListingAnalysisRow
): ListingSummary {
  const view = getListingPublicViewFromRow(listing, analysis, {
    requireTrustworthyRent: false,
  });
  if (!view) return summary;
  const card = view.card;
  const inv = invFromListing(listing) as { rent_confidence?: string | null } | null;
  const fichaOpportunity = resolveListingOpportunityForUi({
    price: Number(listing.price),
    sqm: card.sqm ?? null,
    title: card.title ?? null,
    sourcePortal: card.sourcePortal ?? null,
    sourceUrl: card.sourceUrl ?? null,
    scrapedAt: card.scrapedAt ?? null,
    rentConfidence: inv?.rent_confidence ?? null,
    displayRoi: card.roi,
    summary,
    feed: {
      feedOpportunityScore: card.score,
      feedDiscountPct: card.discountPct,
      feedValuationMid: card.valuationMid,
      feedEngineV2: card.engineV2,
      feedDiscountVerified: card.discountVerified,
      feedNeedsReview: card.needsReview,
      feedDataConfidence: card.dataConfidence,
    },
  });
  const roiSynced = syncSummaryRentRoiFromPublicCard(summary, {
    roi: card.roi,
    rentEst: card.rentEst,
  });
  return { ...roiSynced, opportunity: fichaOpportunity };
}

function syncSummaryRentRoiFromPublicCard(
  summary: ListingSummary,
  card: { roi: number | null; rentEst: number | null }
): ListingSummary {
  if (card.roi == null && card.rentEst == null) return summary;
  return {
    ...summary,
    roi: {
      ...summary.roi,
      grossRoiPct: card.roi ?? summary.roi.grossRoiPct,
      rentEstMonthly: card.rentEst ?? summary.roi.rentEstMonthly,
    },
  };
}

/** Métricas comparables para tests de paridad (tolerancia 0). */
export function publicViewParityTuple(view: ListingPublicView | null) {
  if (!view) return null;
  return {
    score: view.score,
    roi: view.roi,
    discountPct: view.discountPct,
    valuationMid: view.valuationMid,
    discountVerified: view.discountVerified,
    rentEst: view.rentEst,
  };
}