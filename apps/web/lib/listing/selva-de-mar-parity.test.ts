import { describe, expect, it } from "vitest";
import {
  getListingPublicViewForFicha,
  getListingPublicViewFromRow,
  publicViewParityTuple,
} from "@/lib/listing/get-listing-public-view";
import { listingRowToFeedCard } from "@/lib/opportunities/listing-row-to-feed-card";
import { applyPublicFeedDisplayPolicy } from "@/lib/engine-v2/feed-ranking";

/** Caso real prod: Carrer de la Selva de Mar 202, Barcelona (evidencia Daniel). */
export const SELVA_DE_MAR_202_ID = "93a9e2b5-03bb-40f9-9b87-ef1d724dbbe1";

const selvaRow = {
  id: SELVA_DE_MAR_202_ID,
  title: "INTERMEDIATE_FLOOR · Carrer de la Selva de Mar, 202, Sant Martí, Sant Martí",
  price: 219_000,
  sqm: 56,
  city: "Barcelona",
  postal_code: "08019",
  property_kind: "flat",
  source_portal: "fotocasa",
  source_url: "https://example.com/listing",
  thumbnail_url: "https://images.example/1.jpg",
  scraped_at: new Date().toISOString(),
  opportunity_score: 95,
  opportunity_discount_pct: 36.9,
  opportunity_valuation_mid: 347_289,
  opportunity_computed_at: new Date().toISOString(),
  opportunity_engine_version: "legacy-v1",
  opportunity_discount_verified: false,
  opportunity_needs_review: false,
  opportunity_data_confidence: null,
  listing_investment: {
    rent_est: 1370,
    roi_gross: 7.507,
    rent_confidence: "high",
    comparables_count: 10,
  },
};

describe("regresión Selva de Mar 202 — feed = ficha", () => {
  it("score, ROI, descuento y valoración coinciden (tolerancia 0)", () => {
    const feedView = getListingPublicViewFromRow(selvaRow, undefined, {
      requireTrustworthyRent: false,
    });
    const ficha = getListingPublicViewForFicha(selvaRow, undefined, {
      comps: [],
      notary: null,
      official: [],
    });
    expect(feedView).not.toBeNull();
    expect(ficha).not.toBeNull();

    const feedTuple = publicViewParityTuple(feedView);
    const fichaTuple = publicViewParityTuple(ficha!.view);

    expect(feedView!.score).toBeLessThanOrEqual(69);
    expect(feedTuple?.score).toBe(fichaTuple?.score);
    expect(feedView!.discountPct).not.toBeNull();
    expect(feedView!.valuationMid).not.toBeNull();
    expect(feedView!.discountVerified).toBe(false);
    expect(feedTuple?.roi).toBe(fichaTuple?.roi);
    expect(feedTuple?.discountPct).toBe(fichaTuple?.discountPct);
    expect(feedTuple?.valuationMid).toBe(fichaTuple?.valuationMid);
    expect(feedTuple?.discountVerified).toBe(fichaTuple?.discountVerified);

    expect(ficha!.fichaOpportunity.opportunityScore).toBe(feedView!.score);
    expect(ficha!.fichaOpportunity.discountPct).toBe(feedView!.discountPct);

    const legacyDual =
      applyPublicFeedDisplayPolicy(listingRowToFeedCard(selvaRow)).score !==
      ficha!.fichaOpportunity.opportunityScore;
    expect(legacyDual).toBe(false);
  });
});