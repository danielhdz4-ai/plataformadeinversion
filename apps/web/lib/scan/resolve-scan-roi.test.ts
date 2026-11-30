import { describe, expect, it } from "vitest";
import { estimateRoomRentMonthly } from "@/lib/listing/room-rent";
import { scanRentAndRoiForListing } from "@/lib/scan/resolve-scan-roi";

describe("scanRentAndRoiForListing", () => {
  it("buy ordena por precio sin ROI", () => {
    const r = scanRentAndRoiForListing("buy", 200_000, 3, undefined);
    expect(r.roiGross).toBe(0);
    expect(r.rentMonthly).toBeNull();
  });

  it("buy_to_rent usa rent_est del listing_investment", () => {
    const r = scanRentAndRoiForListing("buy_to_rent", 150_000, 2, {
      rent_est: 750,
      roi_gross: 6,
      rent_confidence: "high",
      comparables_count: 12,
    });
    expect(r.roiGross).toBeGreaterThan(0);
    expect(r.rentMonthly).toBe(750);
  });

  it("buy_to_rent_rooms suma habitaciones con comparables reales", () => {
    const comps = [
      { id: "a", title: "Habitación en Madrid", price: 400, sqm: 12, bedrooms: 1, distanceM: 200 },
      { id: "b", title: "Habitación compartida", price: 450, sqm: 14, bedrooms: 1, distanceM: 400 },
      { id: "c", title: "Room en alquiler", price: 420, sqm: 11, bedrooms: 1, distanceM: 600 },
    ];
    const est = estimateRoomRentMonthly(comps, 3);
    expect(est.total).toBeGreaterThan(1000);
    const r = scanRentAndRoiForListing(
      "buy_to_rent_rooms",
      180_000,
      3,
      { rent_est: 900, roi_gross: 6, rent_confidence: "medium", comparables_count: 5 },
      comps
    );
    expect(r.roiGross).toBeGreaterThan(6);
    expect(r.rentMonthly).toBe(est.total);
  });
});