import { describe, expect, it } from "vitest";
import { buildPriceEvolutionFromNotary } from "@/lib/listing/price-evolution-from-notary";

describe("buildPriceEvolutionFromNotary", () => {
  it("no devuelve series inventadas si el notariado es estimado", () => {
    const block = buildPriceEvolutionFromNotary(3200, {
      priceM2: 3200,
      avgPrice: 180_000,
      avgSurface: 56,
      operationsCount: 3,
      period: "2024",
      esEstimado: true,
      portal: null,
    });
    expect(block.displayable).toBe(false);
    expect(block.saleM2).toHaveLength(0);
    expect(block.rentM2).toHaveLength(0);
  });

  it("sin portal devuelve displayable false (sin buildEstimatedEvolution)", () => {
    const block = buildPriceEvolutionFromNotary(2800, null);
    expect(block.displayable).toBe(false);
    expect(block.saleM2).toHaveLength(0);
  });
});