import { describe, expect, it, vi } from "vitest";
import { queryListingsForCpZone } from "@/lib/map/query-listings-for-cp";

describe("queryListingsForCpZone", () => {
  it("no llama a tag_listings_postal_code (solo lectura)", async () => {
    const rpc = vi.fn(async (fn: string) => {
      if (fn === "listings_for_postal_code_map" || fn === "listings_for_postal_code") {
        return {
          data: [
            {
              id: "a",
              price: 100_000,
              roi_gross: 5,
              lng: -3.7,
              lat: 40.4,
              geocode_quality: 1,
              rent_confidence: "high",
              source_portal: "fotocasa",
              postal_code: "28012",
            },
          ],
          error: null,
        };
      }
      return { data: null, error: { message: `unexpected ${fn}` } };
    });

    const { rows, dbError } = await queryListingsForCpZone(
      { rpc },
      { cp: "28012", lng: -3.7, lat: 40.42, radiusM: 5500, maxRows: 800, singleRpc: true }
    );

    expect(dbError).toBeNull();
    expect(rows).toHaveLength(1);
    expect(rpc.mock.calls.every(([name]) => name === "listings_for_postal_code_map")).toBe(true);
  });

  it("limita pasos de radio para latencia (máx. 2 por defecto)", async () => {
    const rpc = vi.fn(async () => ({ data: [], error: null }));
    await queryListingsForCpZone(
      { rpc },
      { cp: "28012", lng: -3.7, lat: 40.42, radiusM: 5500, maxRows: 800, stockTarget: 9999, maxRadiusSteps: 2 }
    );
    expect(rpc.mock.calls.length).toBeLessThanOrEqual(2);
  });
});