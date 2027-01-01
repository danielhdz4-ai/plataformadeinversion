import { describe, expect, it } from "vitest";
import { showcaseRowToAnalysis, showcaseRowToListingRecord } from "@/lib/listing/showcase-parity";
import { getListingPublicViewFromRow } from "@/lib/listing/get-listing-public-view";
import { feedShowcaseRowToCard } from "@/lib/opportunities/feed-showcase-row";

const baseRow = {
  listing_id: "b69cf547-5321-44b6-b4e2-506584123416",
  verified: true,
  score: 80,
  engine_score: 80,
  discount_pct: 28.2,
  valuation_mid: 445000,
  roi_gross: 5.21,
  rent_est: 1388,
  rent_confidence: "high",
  comparables_count: 12,
  data_confidence: "A",
  score_version: "v2-shadow-0.4.2",
  needs_review: false,
  title: "Piso en Chamberí, Madrid",
  price: 319500,
  sqm: 78,
  city: "Madrid",
  postal_code: "28010",
  source_portal: "fotocasa",
  source_url: "https://x",
  thumbnail_url: "https://img/x.jpg",
  bedrooms: 3,
  bathrooms: 2,
  scraped_at: "2026-12-10T00:00:00Z",
  property_kind: "piso",
  price_drop_pct: null,
  price_previous: null,
  lng: -3.7,
  lat: 40.43,
};

describe("paridad tarjeta ↔ ficha sobre la misma fila feed_showcase", () => {
  it("score, descuento, ROI y renta son idénticos entre feedShowcaseRowToCard y getListingPublicViewFromRow", () => {
    const card = feedShowcaseRowToCard(baseRow as never);
    const record = showcaseRowToListingRecord(baseRow);
    const analysis = showcaseRowToAnalysis(baseRow);
    const view = getListingPublicViewFromRow(record, analysis ?? undefined, {
      requireTrustworthyRent: false,
    });
    expect(view).not.toBeNull();
    expect(view!.score).toBe(card.score);
    expect(view!.discountPct).toBe(card.discountPct);
    expect(view!.roi).toBe(card.roi);
    expect(view!.rentEst).toBe(card.rentEst);
  });

  it("descuento incoherente en discount_pct se alinea al implícito en tarjeta y ficha", () => {
    const skewed = { ...baseRow, discount_pct: 37 };
    const card = feedShowcaseRowToCard(skewed as never);
    const record = showcaseRowToListingRecord(skewed);
    const view = getListingPublicViewFromRow(
      record,
      showcaseRowToAnalysis(skewed) ?? undefined,
      { requireTrustworthyRent: false }
    );
    expect(card.discountPct).toBe(28.2);
    expect(view!.discountPct).toBe(card.discountPct);
  });
});
