import { describe, expect, it } from "vitest";
import { shouldTeaserLockListing } from "./showcase-teaser";

describe("shouldTeaserLockListing", () => {
  it("deja visibles los primeros resultados", () => {
    expect(shouldTeaserLockListing(0, "abc")).toBe(false);
    expect(shouldTeaserLockListing(2, "abc")).toBe(false);
  });

  it("bloquea algunos índices altos", () => {
    expect(shouldTeaserLockListing(3, "test-id-1")).toBe(true);
  });
});