import { applyAnalysisToCard, type ListingAnalysisRow } from "@/lib/engine-v2/load-analysis-map";
import { ACTIVE_ENGINE_VERSION } from "@/lib/engine-v2/constants";
import { sanitizeOpportunityFields } from "@/lib/listing/sanitize-opportunity";

export type FeedCard = {
  id: string;
  price: number;
  score: number | null;
  discountPct: number | null;
  valuationMid: number | null;
  roi: number | null;
  rentConfidence: string | null;
  scoreVersion?: string | null;
  discountVerified?: boolean;
  dataConfidence?: string | null;
  needsReview?: boolean;
  engineScore?: number | null;
};

/** Sin fila v2: no mostrar descuento ni score alto (legacy engañoso). */
export function legacyCardWithoutV2Analysis<T extends FeedCard>(card: T): T {
  const clean = sanitizeOpportunityFields({
    price: card.price,
    valuationMid: null,
    discountConservativePct: null,
    discountVerified: false,
    opportunityScore: card.score,
    displayRoiPct: card.roi,
    needsReview: false,
  });
  return {
    ...card,
    discountPct: null,
    valuationMid: null,
    score: clean.opportunityScore ?? (card.score != null && card.score >= 85 ? null : card.score),
    scoreVersion: null,
    discountVerified: false,
    dataConfidence: null,
    needsReview: false,
  };
}

export function applyV2FeedPolicy<T extends FeedCard>(
  card: T,
  analysis: ListingAnalysisRow | undefined
): (T & FeedCard) | null {
  if (analysis) {
    if (analysis.needs_review) return null;
    if (analysis.engine_version !== ACTIVE_ENGINE_VERSION) return null;
    const applied = applyAnalysisToCard(card, analysis);
    const verified = Boolean(applied.discountVerified);
    const conf = String(applied.dataConfidence ?? "").toUpperCase();
    if (!verified) {
      applied.discountPct = null;
      if ((applied.score ?? 0) >= 85) {
        applied.score = applied.score != null ? Math.min(84, applied.score) : null;
      }
    }
    if (verified && conf !== "A" && conf !== "B") {
      applied.discountVerified = false;
      applied.discountPct = null;
    }
    return applied;
  }
  return legacyCardWithoutV2Analysis(card);
}

export function rankEscaparateCards<T extends FeedCard>(cards: (T | null)[]): T[] {
  const list = cards.filter((c): c is T => c != null);
  return list.sort((a, b) => {
    const av = a.discountVerified && a.scoreVersion === ACTIVE_ENGINE_VERSION ? 1 : 0;
    const bv = b.discountVerified && b.scoreVersion === ACTIVE_ENGINE_VERSION ? 1 : 0;
    if (bv !== av) return bv - av;
    const ah = a.scoreVersion === ACTIVE_ENGINE_VERSION ? 1 : 0;
    const bh = b.scoreVersion === ACTIVE_ENGINE_VERSION ? 1 : 0;
    if (bh !== ah) return bh - ah;
    return (b.score ?? 0) - (a.score ?? 0);
  });
}