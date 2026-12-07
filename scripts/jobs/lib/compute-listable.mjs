/**
 * Espejo de apps/web/lib/listing/compute-listable.ts para jobs Node (sin TS).
 */
export function computeListable(input) {
  const fails = [];
  const price = Number(input.price);
  if (!Number.isFinite(price) || price < 28_000) fails.push("price");

  const sqm = input.sqm != null && input.sqm >= 30 ? Number(input.sqm) : null;
  if (sqm == null) fails.push("sqm");

  const rent = input.rentEst != null && input.rentEst >= 150 ? Number(input.rentEst) : null;
  if (rent == null) fails.push("rent");

  let roi = input.roiGross;
  if ((roi == null || roi <= 0) && rent != null && price >= 28_000) {
    roi = (rent * 12 * 100) / price;
  }
  if (roi == null || roi <= 0 || roi > 50) fails.push("roi");

  if (input.opportunityScore == null || input.opportunityScore <= 0) fails.push("score");

  const val = input.opportunityValuationMid;
  if (val == null || val <= 0) fails.push("valuation");

  const disc = input.opportunityDiscountPct;
  if (disc == null || disc <= 0 || disc > 60) fails.push("discount");

  return {
    isListable: fails.length === 0,
    reason: fails.length ? fails.join(",") : null,
  };
}