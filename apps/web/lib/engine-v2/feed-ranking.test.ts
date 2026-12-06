import { describe, expect, it } from "vitest";
import {
  ACTIVE_ENGINE_VERSION,
} from "@/lib/engine-v2/constants";
import {
  applySyncedV2FeedPolicy,
  applyV2FeedPolicy,
  cardHasSyncedEngineV2,
  rankEscaparateCards,
} from "@/lib/engine-v2/feed-ranking";

const base = {
  id: "a",
  price: 200_000,
  score: 72,
  discountPct: 14,
  valuationMid: 230_000,
  roi: 6.2,
  rentConfidence: "medium" as const,
};

describe("feed-ranking v2 sincronizado en listings", () => {
  it("detecta fila publicada con versión y confianza", () => {
    expect(
      cardHasSyncedEngineV2({
        ...base,
        scoreVersion: ACTIVE_ENGINE_VERSION,
        dataConfidence: "B",
        discountVerified: true,
      })
    ).toBe(true);
  });

  it("conserva verificado cuando no hay listing_analysis en el mapa", () => {
    const out = applyV2FeedPolicy(
      {
        ...base,
        scoreVersion: ACTIVE_ENGINE_VERSION,
        dataConfidence: "B",
        discountVerified: true,
      },
      undefined
    );
    expect(out?.discountVerified).toBe(true);
    expect(out?.scoreVersion).toBe(ACTIVE_ENGINE_VERSION);
    expect(out?.discountPct).toBe(14);
  });

  it("sube verificados reales en el ranking", () => {
    const cards = rankEscaparateCards([
      applySyncedV2FeedPolicy({
        ...base,
        id: "legacy",
        score: 80,
        scoreVersion: null,
        dataConfidence: null,
        discountVerified: false,
        discountPct: null,
      }),
      applySyncedV2FeedPolicy({
        ...base,
        id: "verified",
        score: 65,
        scoreVersion: ACTIVE_ENGINE_VERSION,
        dataConfidence: "B",
        discountVerified: true,
      }),
    ]);
    expect(cards[0]?.id).toBe("verified");
  });
});