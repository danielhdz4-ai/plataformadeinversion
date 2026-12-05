import { mapCatalogStatsRpc, type CanonicalCatalogStats } from "@/lib/catalog/canonical-stats";
import type { SupabaseClient } from "@supabase/supabase-js";

export async function fetchCatalogStats(
  supabase: SupabaseClient,
  cp: string | null = null
): Promise<CanonicalCatalogStats | null> {
  const { data, error } = await supabase.rpc("catalog_stats", { p_cp: cp });
  if (error || !data || typeof data !== "object") return null;
  return mapCatalogStatsRpc(data as Record<string, unknown>);
}