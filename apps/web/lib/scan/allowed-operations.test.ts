import { describe, expect, it } from "vitest";
import { assertScanOperationAllowed, isScanOperationAllowedForApi } from "./allowed-operations";

describe("allowed scan operations", () => {
  it("permite modos con motor", () => {
    expect(isScanOperationAllowedForApi("buy_to_rent")).toBe(true);
    expect(isScanOperationAllowedForApi("buy")).toBe(true);
  });

  it("rechaza flip y sublease", () => {
    for (const op of ["flip", "sublease", "sublease_rooms", "buy_to_rent_airbnb"]) {
      expect(isScanOperationAllowedForApi(op)).toBe(false);
      expect(assertScanOperationAllowed(op).ok).toBe(false);
    }
  });
});