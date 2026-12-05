import { describe, expect, it } from "vitest";
import {
  dedupeScanListingsByPriceRent,
  haversineKm,
  isEligibleForScanRanking,
  isScanPriceImplausible,
} from "./scan-listing-quality";

describe("scan listing quality", () => {
  it("rechaza geocode_quality null", () => {
    const r = isEligibleForScanRanking(
      { id: "z", price: 150_000, sqm: 80, geocode_quality: null, postal_code: "28013" },
      { lng: -3.7, lat: 40.4 },
      { centerLng: -3.7, centerLat: 40.4, radiusKm: 2, placeLabel: "Madrid" }
    );
    expect(r.ok).toBe(false);
  });

  it("rechaza geocode_quality 5", () => {
    const r = isEligibleForScanRanking(
      {
        id: "a",
        price: 150_000,
        sqm: 80,
        geocode_quality: 5,
        postal_code: "28013",
      },
      { lng: -3.7, lat: 40.4 },
      { centerLng: -3.7, centerLat: 40.4, radiusKm: 2, placeLabel: "CP 28013 Madrid" }
    );
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.reason).toBe("geo");
  });

  it("rechaza CP cuyo centroide está fuera del radio (pin engañoso)", () => {
    const r = isEligibleForScanRanking(
      {
        id: "c",
        price: 150_000,
        sqm: 80,
        geocode_quality: 4,
        postal_code: "28033",
      },
      { lng: -3.7038, lat: 40.4168 },
      { centerLng: -3.7038, centerLat: 40.4168, radiusKm: 2, placeLabel: "Madrid centro" },
      { cpCentroid: { lat: 40.48, lng: -3.65 } }
    );
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.reason).toBe("distance");
  });

  it("rechaza listing fuera del radio", () => {
    const far = { lng: -4.5, lat: 40.4 };
    const km = haversineKm(40.4, -3.7, far.lat, far.lng);
    expect(km).toBeGreaterThan(50);
    const r = isEligibleForScanRanking(
      {
        id: "b",
        price: 150_000,
        sqm: 80,
        geocode_quality: 3,
        postal_code: "28013",
      },
      far,
      { centerLng: -3.7, centerLat: 40.4, radiusKm: 2, placeLabel: "Madrid" }
    );
    expect(r.ok).toBe(false);
  });

  it("rechaza precio absurdo en capital", () => {
    expect(
      isScanPriceImplausible(15_000, 73, { placeLabel: "Madrid" }, "Madrid")
    ).toBe(true);
  });

  it("dedupe por precio y renta", () => {
    const rows = [
      { id: "1", price: 25_000, sqm: 48 },
      { id: "2", price: 25_000, sqm: 83 },
    ];
    const rent = new Map([
      ["1", 400],
      ["2", 400],
    ]);
    const out = dedupeScanListingsByPriceRent(rows, rent);
    expect(out).toHaveLength(1);
    expect(out[0].id).toBe("2");
  });
});