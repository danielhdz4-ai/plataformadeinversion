import { describe, expect, it } from "vitest";
import { cpMapRowHydrated } from "@/lib/map/query-listings-for-cp";

describe("cpMapRowHydrated", () => {
  it("detecta filas de listings_for_postal_code_map", () => {
    expect(
      cpMapRowHydrated({
        id: "a",
        price: 1,
        roi_gross: 1,
        lng: 0,
        lat: 0,
        geocode_quality: 1,
        rent_confidence: "high",
        source_portal: "fotocasa",
        postal_code: "28012",
        title: "Piso",
        property_kind: "piso",
        source_url: "https://example.com",
        city: "Madrid",
        thumbnail_url: null,
        bedrooms: 2,
        bathrooms: 1,
        sqm: 80,
        scraped_at: "2027-01-01T00:00:00Z",
        rent_est: 900,
        comparables_count: 3,
      })
    ).toBe(true);
  });

  it("RPC legacy sin metadatos no hidrata", () => {
    expect(
      cpMapRowHydrated({
        id: "a",
        price: 1,
        roi_gross: 1,
        lng: 0,
        lat: 0,
        geocode_quality: 1,
        rent_confidence: "high",
        source_portal: "fotocasa",
        postal_code: "28012",
      })
    ).toBe(false);
  });
});