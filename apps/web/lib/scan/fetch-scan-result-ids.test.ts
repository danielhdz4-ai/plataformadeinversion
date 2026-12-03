import type { SupabaseClient } from "@supabase/supabase-js";
import { describe, expect, it } from "vitest";
import { fetchAllScanResultListingIds } from "./fetch-scan-result-ids.server";

function makeSupabase(pages: { listing_id: string }[][]) {
  let call = 0;
  return {
    from: () => ({
      select: () => ({
        eq: () => ({
          order: () => ({
            range: (from: number, to: number) => {
              const page = pages[call] ?? [];
              call += 1;
              return Promise.resolve({ data: page, error: null });
            },
          }),
        }),
      }),
    }),
  };
}

describe("fetchAllScanResultListingIds", () => {
  it("pagina más de 1000 filas", async () => {
    const page0 = Array.from({ length: 1000 }, (_, i) => ({ listing_id: `a-${i}` }));
    const page1 = Array.from({ length: 489 }, (_, i) => ({ listing_id: `b-${i}` }));
    const supabase = makeSupabase([page0, page1]) as unknown as SupabaseClient;
    const ids = await fetchAllScanResultListingIds(supabase, "scan-1");
    expect(ids).toHaveLength(1489);
    expect(ids[0]).toBe("a-0");
    expect(ids[1000]).toBe("b-0");
  });
});