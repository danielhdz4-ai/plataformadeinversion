/**
 * Coste real de la operación (compra + ITP + cierre). Una sola fórmula para app, marketing y calculadora.
 */
export const CLOSING_COST_PCT = 0.01;
export const CLOSING_COST_FIXED = 300;
/** Provisiones (IBI, comunidad, seguro, mantenimiento, vacíos). */
export const EXPENSE_RATIO = 0.18;

export function purchaseClosingCosts(price: number): number {
  const p = Math.max(0, price || 0);
  return p * CLOSING_COST_PCT + CLOSING_COST_FIXED;
}

export type DealNumbers = {
  price: number;
  taxPct: number;
  taxAmount: number;
  closingCosts: number;
  totalCost: number;
  cashInvested: number;
  rentMonthly: number | null;
  grossYieldPct: number | null;
  netYieldPct: number | null;
};

export function computeDealNumbers(input: {
  price: number;
  taxPct?: number | null;
  taxAmount?: number | null;
  rentMonthly?: number | null;
  cashInvested?: number | null;
}): DealNumbers {
  const price = Math.max(0, input.price || 0);
  const taxPct = input.taxPct ?? 8;
  const taxAmount = input.taxAmount ?? price * (taxPct / 100);
  const closingCosts = purchaseClosingCosts(price);
  const totalCost = price + taxAmount + closingCosts;
  const rentMonthly = input.rentMonthly ?? null;
  const annualNetRent = rentMonthly != null ? rentMonthly * 12 * (1 - EXPENSE_RATIO) : null;
  return {
    price,
    taxPct,
    taxAmount,
    closingCosts,
    totalCost,
    cashInvested: input.cashInvested ?? totalCost,
    rentMonthly,
    grossYieldPct:
      rentMonthly != null && totalCost > 0 ? ((rentMonthly * 12) / totalCost) * 100 : null,
    netYieldPct: annualNetRent != null && totalCost > 0 ? (annualNetRent / totalCost) * 100 : null,
  };
}