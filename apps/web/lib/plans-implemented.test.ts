import { describe, expect, it } from "vitest";
import { PLAN_ROW_ORDER, PLANS, type PlanRowKey } from "@/lib/plans";
import { PLAN_FEATURE_IMPLEMENTED, PLAN_ROW_IMPLEMENTED } from "@/lib/plans-implemented";

describe("planes vs implementado", () => {
  it("ningún plan de pago promete fila no implementada como incluida", () => {
    for (const plan of Object.values(PLANS)) {
      if (plan.priceMonthlyEur === 0) continue;
      for (const key of PLAN_ROW_ORDER) {
        if (!PLAN_ROW_IMPLEMENTED[key]) {
          expect(plan.rows[key]).toBe(false);
        }
      }
    }
  });

  it("features flags del código no marcan true lo no implementado", () => {
    const map: Record<keyof typeof PLAN_FEATURE_IMPLEMENTED, PlanRowKey | null> = {
      fullShowcase: "showcase",
      fullListingDetail: "detail",
      priceHistory: "detail",
      fullCalculator: "calculator",
      savedScenarios: "saved",
      dailyAlerts: "alerts",
      roomRental: "rooms",
      censusDetail: "census",
      lightCrm: "crm",
      pdfReport: "pdf",
    };
    for (const [feat, implemented] of Object.entries(PLAN_FEATURE_IMPLEMENTED)) {
      if (implemented) continue;
      for (const plan of Object.values(PLANS)) {
        if (plan.priceMonthlyEur === 0) continue;
        const row = map[feat as keyof typeof PLAN_FEATURE_IMPLEMENTED];
        if (row) expect(plan.rows[row]).toBe(false);
      }
    }
  });
});