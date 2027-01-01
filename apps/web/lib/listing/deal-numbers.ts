import type { ListingSummary } from "@/lib/listing/summary-types";
import {
  CLOSING_COST_FIXED,
  CLOSING_COST_PCT,
  EXPENSE_RATIO,
  computeDealNumbers as computeDealNumbersCore,
  purchaseClosingCosts,
  type DealNumbers,
} from "@pi/roi-engine";

export {
  CLOSING_COST_FIXED,
  CLOSING_COST_PCT,
  EXPENSE_RATIO,
  purchaseClosingCosts,
  type DealNumbers,
};

/** @see packages/roi-engine/src/deal-numbers.ts */
export const computeDealNumbers = computeDealNumbersCore;

export function dealNumbersFromSummary(summary: ListingSummary, price: number): DealNumbers {
  return computeDealNumbers({
    price,
    taxPct: summary.roi.purchaseTaxPct,
    taxAmount: summary.roi.purchaseTaxAmount,
    rentMonthly: summary.roi.rentEstMonthly,
    cashInvested: summary.roi.totalCashInvested,
  });
}

export function fmtEur(n: number | null | undefined): string {
  return n == null ? "—" : `${Math.round(n).toLocaleString("es-ES")} €`;
}