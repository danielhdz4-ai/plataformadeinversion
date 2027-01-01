import { describe, expect, it } from "vitest";
import { calculateBuyToLetPro } from "./calculator.js";
import { computeDealNumbers } from "./deal-numbers.js";

describe("computeDealNumbers ↔ calculadora (sin hipoteca)", () => {
  it("coste total coincide con inversión inicial al 100 % entrada", () => {
    const price = 422_000;
    const itpPct = 10;
    const rent = 771;
    const deal = computeDealNumbers({ price, taxPct: itpPct, rentMonthly: rent });
    const calc = calculateBuyToLetPro({
      purchasePrice: price,
      itpPct,
      ajdPct: 0,
      renovation: 0,
      monthlyRent: rent,
      occupancyPct: 100,
      leverage: false,
      downPaymentPct: 100,
      mortgageYears: 30,
      mortgageRatePct: 2,
      ibiRatePct: 0.84,
      cadastralValuePct: 50,
      monthlyOpex: 0,
    });
    expect(calc.closingCosts).toBe(deal.closingCosts);
    expect(calc.totalInitialInvestment).toBeCloseTo(deal.totalCost, 0);
  });
});