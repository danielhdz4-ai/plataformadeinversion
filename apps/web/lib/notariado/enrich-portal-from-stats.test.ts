import { describe, expect, it } from "vitest";
import { enrichNotaryPortal } from "./enrich-portal-from-stats";

describe("enrichNotaryPortal", () => {
  it("crea serie mensual desde agregados CP", () => {
    const portal = enrichNotaryPortal(null, {
      priceM2: 4200,
      operationsCount: 120,
      period: "2025",
      postalCode: "28005",
    });
    expect(portal?.monthly.labels.length).toBeGreaterThanOrEqual(12);
    expect(portal?.monthly.priceM2[0]).toBe(4200);
    expect(portal?.monthly.salesCount.length).toBeGreaterThanOrEqual(2);
  });
});