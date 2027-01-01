import {
  EXPENSE_RATIO,
  CLOSING_COST_FIXED,
  CLOSING_COST_PCT,
  grossRoiPct,
  purchaseClosingCosts,
} from "@pi/roi-engine";
import type { DealNumbersV2, ListingInput, RentEstimate, RenovationEstimate, ValuationResult } from "./types.js";

export { CLOSING_COST_PCT, CLOSING_COST_FIXED, EXPENSE_RATIO };

export function computeDeal(
  listing: ListingInput,
  _valuation: ValuationResult,
  rent: RentEstimate,
  renovation: RenovationEstimate,
  itpPct: number
): DealNumbersV2 {
  const price = listing.price;
  const itpAmount = price * (itpPct / 100);
  const closingCosts = purchaseClosingCosts(price);
  const renoMid = renovation.renoMid ?? 0;
  const totalCost = price + itpAmount + closingCosts + renoMid;

  const rLow = rent.rentLow;
  const rMid = rent.rentMid;
  const rHigh = rent.rentHigh;

  const gross = (r: number | null) =>
    r != null && totalCost > 0 ? grossRoiPct(price, r) : null;
  const net = (r: number | null) =>
    r != null && totalCost > 0 ? ((r * 12 * (1 - EXPENSE_RATIO)) / totalCost) * 100 : null;

  return {
    totalCost: Math.round(totalCost),
    itpPct,
    itpAmount: Math.round(itpAmount),
    closingCosts: Math.round(closingCosts),
    roiGrossPct: gross(rMid),
    roiGrossLow: gross(rLow),
    roiGrossHigh: gross(rHigh),
    roiNetPct: net(rMid),
    roiNetLow: net(rLow),
    roiNetHigh: net(rHigh),
    cashOnCashPct: net(rMid),
    expenseRatio: EXPENSE_RATIO,
  };
}