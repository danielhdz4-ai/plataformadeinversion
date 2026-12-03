import { describe, expect, it } from "vitest";
import { mergePagedIdSlices, POLYGON_ID_PAGE_SIZE } from "@/lib/scan/polygon-listing-ids.server";

describe("polygon listing ids pagination", () => {
  it("recompone 1500 ids en páginas de 500", () => {
    const ids = Array.from({ length: 1500 }, (_, i) => `id-${i}`);
    const pages: string[][] = [];
    for (let o = 0; o < ids.length; o += POLYGON_ID_PAGE_SIZE) {
      pages.push(ids.slice(o, o + POLYGON_ID_PAGE_SIZE));
    }
    expect(pages).toHaveLength(3);
    const merged = mergePagedIdSlices(pages, 1500);
    expect(merged).toHaveLength(1500);
    expect(merged[0]).toBe("id-0");
    expect(merged[1499]).toBe("id-1499");
  });

  it("falla si el total no cuadra", () => {
    expect(() => mergePagedIdSlices([["a", "b"]], 3)).toThrow();
  });
});