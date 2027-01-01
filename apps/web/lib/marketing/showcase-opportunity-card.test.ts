import { describe, expect, it } from "vitest";
import { ACTIVE_ENGINE_VERSION } from "@/lib/engine-v2/constants";
import type { FeedShowcaseRow } from "@/lib/opportunities/feed-showcase-row";
import { itpPctFromPostalCode } from "@/lib/marketing/resolve-listing-itp-pct";
import {
  grossYieldPctForMarketing,
  netYieldPctForMarketing,
  opportunityCardFromShowcaseRow,
} from "@/lib/marketing/showcase-opportunity-card";

const santanderRow = (): FeedShowcaseRow => ({
  rank: 1,
  listing_id: "11111111-1111-4111-8111-111111111111",
  verified: true,
  score: 72,
  engine_score: 72,
  discount_pct: 12,
  valuation_mid: 210_000,
  roi_gross: 5.9,
  rent_est: 874,
  rent_confidence: "high",
  comparables_count: 8,
  data_confidence: "A",
  score_version: ACTIVE_ENGINE_VERSION,
  needs_review: false,
  title: "Piso en venta en Santander",
  price: 179_000,
  sqm: 85,
  city: "Santander",
  postal_code: "39001",
  source_portal: "fotocasa",
  source_url: "https://example.com/a",
  thumbnail_url: "https://cdn.example/photo.jpg",
  bedrooms: 3,
  bathrooms: 1,
  scraped_at: new Date().toISOString(),
  property_kind: "flat",
  price_drop_pct: null,
  price_previous: null,
  lng: -3.81,
  lat: 43.46,
});

describe("itpPctFromPostalCode", () => {
  it("Madrid 28001 → 6 %, Zaragoza 50xxx → 8 %", () => {
    expect(itpPctFromPostalCode("28001")).toBe(6);
    expect(itpPctFromPostalCode("50001")).toBe(8);
  });
});

describe("opportunityCardFromShowcaseRow (ROI neto en marketing)", () => {
  it("no etiqueta la bruta como roiNet (caso Santander 179k / 874 €)", () => {
    const row = santanderRow();
    const gross = grossYieldPctForMarketing(row.price, row.rent_est);
    const net = netYieldPctForMarketing(row.price, row.rent_est, { postalCode: row.postal_code });
    expect(gross).not.toBeNull();
    expect(net).not.toBeNull();
    expect(gross!).toBeGreaterThan(net!);
    // Bruta simple precio×renta ≈ 5,86 %; la UI antigua mostraba ~5,9 como "neta".
    expect((874 * 12) / 179_000 * 100).toBeGreaterThan(net!);

    const card = opportunityCardFromShowcaseRow(row);
    expect(card).not.toBeNull();
    expect(card!.roiNet).toBe(net);
    expect(card!.roiNet).not.toBe(gross);
    expect(card!.roiNet!).toBeLessThan(5);
  });
});