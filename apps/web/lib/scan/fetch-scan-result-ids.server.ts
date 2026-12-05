import type { SupabaseClient } from "@supabase/supabase-js";

const SCAN_RESULTS_PAGE = 1000;

/** Lista todos los listing_id de un scan (PostgREST limita 1000 filas por petición). */
export async function fetchAllScanResultListingIds(
  supabase: SupabaseClient,
  scanId: string
): Promise<string[]> {
  const ids: string[] = [];
  let from = 0;
  for (;;) {
    const to = from + SCAN_RESULTS_PAGE - 1;
    const { data, error } = await supabase
      .from("scan_results")
      .select("listing_id")
      .eq("scan_id", scanId)
      .order("rank")
      .range(from, to);
    if (error) throw error;
    const batch = data ?? [];
    for (const row of batch) ids.push(row.listing_id as string);
    if (batch.length < SCAN_RESULTS_PAGE) break;
    from += SCAN_RESULTS_PAGE;
  }
  return ids;
}