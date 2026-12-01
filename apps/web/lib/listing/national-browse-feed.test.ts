import { describe, expect, it } from "vitest";
import { diversifyByPostalPrefix } from "./national-browse-feed";

describe("diversifyByPostalPrefix", () => {
  it("mezcla CP distintos", () => {
    const cards = [
      { id: "1", postalCode: "28001" },
      { id: "2", postalCode: "28002" },
      { id: "3", postalCode: "41001" },
      { id: "4", postalCode: "41002" },
    ];
    const out = diversifyByPostalPrefix(cards, 4);
    expect(out).toHaveLength(4);
    const provinces = new Set(out.map((c) => c.postalCode?.slice(0, 2)));
    expect(provinces.size).toBeGreaterThan(1);
  });
});