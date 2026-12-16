import { createAdminClient } from "@/lib/supabase/admin";
import { sanitizeOpportunityFields } from "@/lib/listing/sanitize-opportunity";
import { ACTIVE_ENGINE_VERSION } from "./constants";

export type ListingAnalysisRow = {
  listing_id: string;
  score: number | null;
  score_adjusted: number | null;
  score_for_ranking: number | null;
  discount_mid_pct: number | null;
  discount_conservative_pct: number | null;
  discount_verified: boolean | null;
  valuation_mid: number | null;
  valuation_n_comps?: number | null;
  valuation_confidence: string | null;
  data_confidence: string | null;
  needs_review: boolean | null;
  rent_basis: string | null;
  rent_confidence: string | null;
  roi_net_pct: number | null;
  engine_version: string;
};

export async function loadAnalysisByListingIds(
  ids: string[],
  version = ACTIVE_ENGINE_VERSION
): Promise<Map<string, ListingAnalysisRow>> {
  const map = new Map<string, ListingAnalysisRow>();
  if (!ids.length) return map;
  const admin = createAdminClient();
  const chunk = 80;
  for (let i = 0; i < ids.length; i += chunk) {
    const slice = ids.slice(i, i + chunk);
    const { data, error } = await admin
      .from("listing_analysis")
      .select(
        "listing_id, score, score_adjusted, score_for_ranking, discount_mid_pct, discount_conservative_pct, discount_verified, valuation_mid, valuation_n_comps, valuation_confidence, data_confidence, needs_review, rent_basis, rent_confidence, roi_net_pct, engine_version"
      )
      .in("listing_id", slice)
      .eq("engine_version", version);
    if (error) throw error;
    for (const row of (data ?? []) as ListingAnalysisRow[]) {
      map.set(row.listing_id, row);
    }
  }
  return map;
}

/** Mínimo de comparables que canVerifyDiscount exige (packages/engine/src/discount-verify.ts). */
const COMPARABLES_PARA_VERIFICAR = 6;

export function applyAnalysisToCard<
  T extends {
    id: string;
    price: number;
    score: number | null;
    discountPct: number | null;
    valuationMid: number | null;
    roi: number | null;
    rentConfidence: string | null;
  },
>(card: T, row: ListingAnalysisRow | undefined): T & {
  scoreVersion?: string;
  discountVerified?: boolean;
  dataConfidence?: string | null;
  needsReview?: boolean;
  engineScore?: number | null;
} {
  if (!row) return card;
  const displayScore = row.score_for_ranking ?? row.score_adjusted ?? row.score;
  const discount =
    row.discount_conservative_pct != null
      ? row.discount_conservative_pct
      : row.discount_mid_pct;
  const clean = sanitizeOpportunityFields({
    price: card.price,
    sqm: (card as { sqm?: number | null }).sqm ?? null,
    title: (card as { title?: string | null }).title ?? null,
    propertyKind: (card as { propertyKind?: string | null }).propertyKind ?? null,
    valuationMid: row.valuation_mid ?? card.valuationMid,
    discountConservativePct: discount ?? card.discountPct,
    discountVerified: Boolean(row.discount_verified),
    valuationConfidence: row.valuation_confidence,
    dataConfidence: row.data_confidence,
    needsReview: Boolean(row.needs_review),
    // Muestra del análisis v2: canVerifyDiscount exige ≥6 comparables (o ≥15 ops si hay
    // notaría en el resumen). Sin pasar comps, cualquier análisis v2 verificado degradaba
    // score/descuento a 69 / null frente al escaparate (paridad rota).
    comparablesCount:
      row.valuation_n_comps ??
      (row.discount_verified ? Number(COMPARABLES_PARA_VERIFICAR) : 0),
    opportunityScore: displayScore ?? card.score,
    /** ROI bruto en escaparate (renta×12/precio); nunca roi_net del análisis. */
    displayRoiPct: card.roi,
  });
  return {
    ...card,
    score: clean.opportunityScore ?? displayScore ?? card.score,
    engineScore: clean.opportunityScore ?? displayScore,
    discountPct: clean.discountPct ?? discount ?? card.discountPct,
    valuationMid: clean.valuationMid,
    roi: card.roi,
    rentConfidence: row.rent_confidence ?? card.rentConfidence,
    scoreVersion: row.engine_version,
    discountVerified: clean.discountVerified,
    dataConfidence: row.data_confidence,
    needsReview: Boolean(row.needs_review),
  };
}

/** Aplica motor v2 al resumen de ficha (sin recalcular métricas legacy en cliente). */
export function overlayAnalysisOnSummary<
  T extends {
    price?: number;
    opportunity: import("@/lib/listing/opportunity-metrics").OpportunityMetrics;
    roi?: { grossRoiPct: number | null };
    notary?: { operationsCount: number | null; esEstimado?: boolean } | null;
    comparables?: unknown[];
  },
>(summary: T, row: ListingAnalysisRow | undefined): T {
  if (!row) return summary;
  const displayScore = row.score_for_ranking ?? row.score_adjusted ?? row.score;
  const discount =
    row.discount_conservative_pct != null
      ? row.discount_conservative_pct
      : row.discount_mid_pct;
  const summaryRow = (summary as { listing?: { title?: string | null; sqm?: number | null; property_kind?: string | null }; title?: string | null; sqm?: number | null; propertyKind?: string | null; property_kind?: string | null });
  const clean = sanitizeOpportunityFields({
    price: (summary.roi as { purchasePrice?: number } | undefined)?.purchasePrice ?? 0,
    sqm: summaryRow.sqm ?? null,
    title: summaryRow.title ?? summaryRow.listing?.title ?? null,
    propertyKind:
      summaryRow.propertyKind ??
      summaryRow.property_kind ??
      summaryRow.listing?.property_kind ??
      null,
    valuationMid: row.valuation_mid ?? summary.opportunity.valuationMid,
    discountConservativePct: discount ?? summary.opportunity.discountPct,
    discountVerified: Boolean(row.discount_verified),
    valuationConfidence: row.valuation_confidence,
    dataConfidence: row.data_confidence,
    needsReview: Boolean(row.needs_review),
    operationsCount: summary.notary?.operationsCount ?? null,
    esEstimado: summary.notary?.esEstimado ?? false,
    comparablesCount: summary.comparables?.length ?? 0,
    opportunityScore: displayScore ?? summary.opportunity.opportunityScore,
    displayRoiPct: summary.roi?.grossRoiPct ?? null,
  });
  return {
    ...summary,
    opportunity: {
      ...summary.opportunity,
      opportunityScore: clean.opportunityScore ?? displayScore ?? summary.opportunity.opportunityScore,
      discountPct: clean.discountPct ?? discount ?? summary.opportunity.discountPct,
      valuationMid: clean.valuationMid,
      valuationLow: clean.valuationLow ?? summary.opportunity.valuationLow,
      valuationHigh: clean.valuationHigh ?? summary.opportunity.valuationHigh,
      valuationConfidence:
        row.valuation_confidence === "A"
          ? "high"
          : row.valuation_confidence === "B"
            ? "medium"
            : "low",
      engineV2: true,
      discountVerified: clean.discountVerified,
      needsReview: Boolean(row.needs_review),
      dataConfidence: row.data_confidence,
    },
  };
}