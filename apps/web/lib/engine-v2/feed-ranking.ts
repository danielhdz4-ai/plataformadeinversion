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

/** Campos v2 ya publicados en `listings` (tras sync-engine-v2-to-listings). */
export function cardHasSyncedEngineV2(card: FeedCard): boolean {
  return card.scoreVersion === ACTIVE_ENGINE_VERSION && card.dataConfidence != null;
}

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

function applyG2EscaparateDisplay<T extends FeedCard>(applied: T): T | null {
  if (applied.needsReview) return null;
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

/** Usa columnas oportunidad en listings cuando listing_analysis no viene en el lote. */
export function applySyncedV2FeedPolicy<T extends FeedCard>(card: T): (T & FeedCard) | null {
  if (card.scoreVersion !== ACTIVE_ENGINE_VERSION) return legacyCardWithoutV2Analysis(card);
  if (card.needsReview) return null;

  const conf = String(card.dataConfidence ?? "").toUpperCase();
  const trustedVerified =
    Boolean(card.discountVerified) && (conf === "A" || conf === "B");

  let score = card.score;
  if (score != null && score >= 85 && (card.roi == null || card.roi <= 0)) score = null;
  if (score != null && score >= 85 && !trustedVerified) score = Math.min(score, 84);

  const applied = {
    ...card,
    score,
    engineScore: score,
    discountPct: trustedVerified ? card.discountPct : null,
    valuationMid: card.valuationMid,
    discountVerified: trustedVerified,
    dataConfidence: card.dataConfidence ?? null,
    needsReview: Boolean(card.needsReview),
    scoreVersion: ACTIVE_ENGINE_VERSION,
  };
  return applyG2EscaparateDisplay(applied);
}

export function applyV2FeedPolicy<T extends FeedCard>(
  card: T,
  analysis: ListingAnalysisRow | undefined
): (T & FeedCard) | null {
  if (analysis) {
    if (analysis.needs_review) return null;
    if (analysis.engine_version !== ACTIVE_ENGINE_VERSION) return null;
    const applied = applyAnalysisToCard(card, analysis);
    return applyG2EscaparateDisplay(applied);
  }
  if (cardHasSyncedEngineV2(card)) {
    return applySyncedV2FeedPolicy(card);
  }
  return legacyCardWithoutV2Analysis(card);
}

const BOLD_DISCOUNT_PCT = 25;
const BOLD_SCORE = 85;

function trustedVerifiedG2(card: FeedCard): boolean {
  const conf = String(card.dataConfidence ?? "").toUpperCase();
  return (
    Boolean(card.discountVerified) &&
    card.scoreVersion === ACTIVE_ENGINE_VERSION &&
    (conf === "A" || conf === "B") &&
    !card.needsReview
  );
}

/** Escaparate listable: score alto / descuento fuerte solo con v2 verificado A/B. */
export function applyPublicFeedDisplayPolicy<T extends FeedCard>(card: T): T {
  const bold =
    (card.discountPct ?? 0) >= BOLD_DISCOUNT_PCT || (card.score ?? 0) >= BOLD_SCORE;
  if (bold && !trustedVerifiedG2(card)) {
    const legacy = legacyCardWithoutV2Analysis(card);
    return {
      ...legacy,
      score:
        legacy.score != null && legacy.score >= BOLD_SCORE
          ? Math.min(84, legacy.score)
          : legacy.score,
      discountPct: null,
      valuationMid: null,
    };
  }
  if (cardHasSyncedEngineV2(card)) {
    const synced = applySyncedV2FeedPolicy(card);
    return (synced ?? legacyCardWithoutV2Analysis(card)) as T;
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
    const confRank = (c: string | null | undefined) =>
      c === "A" ? 2 : c === "B" ? 1 : 0;
    const dc = confRank(b.dataConfidence) - confRank(a.dataConfidence);
    if (dc !== 0) return dc;
    return (b.score ?? 0) - (a.score ?? 0);
  });
}