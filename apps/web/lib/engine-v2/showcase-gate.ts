import { dataConfidenceMeetsMin } from "@/lib/engine-v2/data-confidence";

/** Top / hero / chollos: sin revisión pendiente ni confianza C. */
export function passesEngineV2ShowcaseGate(card: {
  needsReview?: boolean;
  dataConfidence?: string | null;
  discountPct?: number | null;
  discountVerified?: boolean;
}): boolean {
  if (card.needsReview) return false;
  if (!dataConfidenceMeetsMin(card.dataConfidence, "B")) return false;
  const d = card.discountPct;
  if (d != null && d > 30 && !card.discountVerified) return false;
  return true;
}