import { grossRoiPct } from "@pi/roi-engine";
import type { DealNumbersV2, ListingInput, RentEstimate, RenovationEstimate, ValuationResult } from "./types.js";

export const CLOSING_COST_PCT = 0.01;
export const CLOSING_COST_FIXED = 300;
export const EXPENSE_RATIO = 0.18;

export function computeDeal(
  listing: ListingInput,
  _valuation: ValuationResult,
  rent: RentEstimate,
  renovation: RenovationEstimate,
  itpPct: number
): DealNumbersV2 {
  const price = listing.price;
  const itpAmount = price * (itpPct / 100);
  const closingCosts = price * CLOSING_COST_PCT + CLOSING_COST_FIXED;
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