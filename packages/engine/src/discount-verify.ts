import type { DataConfidence, ValuationResult } from "./types.js";
import { shouldPublishCpValuation, type PublishCpValuationInput } from "./valuation-publish-gate.js";

export const MAX_VERIFIED_DISCOUNT_PCT = 30;
export const MAX_VALUATION_TO_PRICE_RATIO = 1.6;

export type DiscountVerifyContext = PublishCpValuationInput & {
  price: number;
  valuationMid: number | null;
  valuationConfidence: ValuationResult["valuationConfidence"];
  dataConfidence?: DataConfidence | null;
  needsReview?: boolean;
  discountConservativePct: number | null;
};

/** G2 lanzamiento: descuento verificado solo con muestra y ratio defendibles. */
export function canVerifyDiscount(ctx: DiscountVerifyContext): boolean {
  if (ctx.discountConservativePct == null || ctx.discountConservativePct <= 0) return false;
  if (ctx.discountConservativePct > MAX_VERIFIED_DISCOUNT_PCT) return false;
  if (ctx.valuationConfidence === "C") return false;
  if (ctx.dataConfidence === "C") return false;
  if (ctx.needsReview) return false;

  const publish = shouldPublishCpValuation(ctx);
  if (!publish.publish) return false;

  const mid = ctx.valuationMid;
  if (mid == null || mid <= 0 || ctx.price <= 0) return false;
  if (mid / ctx.price > MAX_VALUATION_TO_PRICE_RATIO) return false;

  const comps = ctx.comparablesCount ?? 0;
  const ops = ctx.operationsCount ?? 0;
  if (comps < 6 && ops < 15) return false;

  return true;
}