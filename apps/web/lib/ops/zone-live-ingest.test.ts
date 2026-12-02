import { describe, expect, it } from "vitest";
import { allowZoneBackgroundIngest } from "./zone-live-ingest";

describe("allowZoneBackgroundIngest", () => {
  it("smart: sólo CP frío o stock bajo", () => {
    expect(allowZoneBackgroundIngest({ mode: "smart", staleZone: true, totalInZone: 200 })).toBe(true);
    expect(allowZoneBackgroundIngest({ mode: "smart", staleZone: false, totalInZone: 10 })).toBe(true);
    expect(allowZoneBackgroundIngest({ mode: "smart", staleZone: false, totalInZone: 200 })).toBe(false);
  });

  it("off nunca background", () => {
    expect(allowZoneBackgroundIngest({ mode: "off", staleZone: true, totalInZone: 0 })).toBe(false);
  });
});