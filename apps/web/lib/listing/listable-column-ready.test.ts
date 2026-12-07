import { describe, expect, it } from "vitest";
import {
  isMissingListableColumnError,
  resetListableColumnReadyCache,
  withListableFilter,
} from "@/lib/listing/listable-column-ready";

describe("listable column fallback", () => {
  it("detecta error de columna ausente", () => {
    expect(
      isMissingListableColumnError(
        "column listings.is_listable does not exist"
      )
    ).toBe(true);
    expect(isMissingListableColumnError("permission denied")).toBe(false);
  });

  it("withListableFilter no añade eq si la columna no está lista", () => {
    const calls: string[] = [];
    const q = {
      eq: (col: string, val: boolean) => {
        calls.push(`${col}=${val}`);
        return q;
      },
    };
    withListableFilter(q, false);
    expect(calls).toHaveLength(0);
    withListableFilter(q, true);
    expect(calls).toContain("is_listable=true");
  });

  it("resetListableColumnReadyCache no lanza", () => {
    resetListableColumnReadyCache();
    expect(true).toBe(true);
  });
});