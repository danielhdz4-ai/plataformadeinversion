import { describe, expect, it } from "vitest";
import { compareFeedRank } from "@/lib/opportunities/feed-cursor";

describe("compareFeedRank", () => {
  it("prioriza verificados y score motor sin cap", () => {
    const verified = {
      id: "a",
      score: 69,
      engineScore: 88,
      discountVerified: true,
      scoreVersion: "v2-shadow-0.4.2",
      discountPct: 12,
      roi: 4,
    };
  const capped = {
      id: "b",
      score: 69,
      engineScore: 69,
      discountVerified: false,
      scoreVersion: "v2-shadow-0.4.2",
      discountPct: 20,
      roi: 8,
    };
    const sorted = [capped, verified].sort(compareFeedRank);
    expect(sorted[0]!.id).toBe("a");
  });
});