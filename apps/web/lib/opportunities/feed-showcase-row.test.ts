import { describe, expect, it } from "vitest";
import { feedShowcaseRowToCard, type FeedShowcaseRow } from "@/lib/opportunities/feed-showcase-row";
import { ACTIVE_ENGINE_VERSION } from "@/lib/engine-v2/constants";

const base: FeedShowcaseRow = {
  rank: 1,
  listing_id: "11111111-1111-4111-8111-111111111111",
  verified: true,
  score: 82,
  engine_score: 82,
  discount_pct: 14.2,
  valuation_mid: 240_000,
  roi_gross: 5.4,
  rent_est: 900,
  rent_confidence: "high",
  comparables_count: 6,
  data_confidence: "A",
  score_version: ACTIVE_ENGINE_VERSION,
  needs_review: false,
  title: "Piso en venta",
  price: 200_000,
  sqm: 80,
  city: "Valencia",
  postal_code: "46001",
  source_portal: "fotocasa",
  source_url: "https://example.com/a",
  thumbnail_url: "https://cdn.example/photo.jpg",
  bedrooms: 3,
  bathrooms: 1,
  scraped_at: "2026-12-01T00:00:00.000Z",
  property_kind: "flat",
  price_drop_pct: null,
  price_previous: null,
  lng: -0.3763,
  lat: 39.4699,
};

describe("feedShowcaseRowToCard", () => {
  it("conserva foto, pins y verificado G2", () => {
    const card = feedShowcaseRowToCard(base);
    expect(card.thumbnailUrl).toBe("https://cdn.example/photo.jpg");
    expect(card.discountVerified).toBe(true);
    expect(card.score).toBe(82);
    expect(card.engineScore).toBe(82);
    expect(card.lng).toBeCloseTo(-0.3763);
    expect(card.lat).toBeCloseTo(39.4699);
    expect(card.roi).toBe(5.4);
  });

  it("ROI mostrable sale de renta real, no del roi_gross crudo si no cuadra", () => {
    const card = feedShowcaseRowToCard({ ...base, verified: false, roi_gross: 4.1, score: 61 });
    expect(card.roi).toBe(5.4);
    expect(card.discountVerified).toBe(false);
  });

  it("descuento con priceOverride usa precio vivo (paridad ficha)", () => {
    const staleShowcase = { ...base, price: 5_000, discount_pct: 99 };
    const card = feedShowcaseRowToCard(staleShowcase, 200_000);
    expect(card.price).toBe(200_000);
    expect(card.discountPct).toBe(16.7);
  });
});
