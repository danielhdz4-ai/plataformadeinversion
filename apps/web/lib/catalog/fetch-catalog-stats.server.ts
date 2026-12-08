import { mapCatalogStatsRpc, type CanonicalCatalogStats } from "@/lib/catalog/canonical-stats";
import { createAdminClient } from "@/lib/supabase/admin";
import { createPublicClient } from "@/lib/supabase/public";
import type { SupabaseClient } from "@supabase/supabase-js";

async function rpcCatalogStats(
  supabase: SupabaseClient,
  cp: string | null
): Promise<CanonicalCatalogStats | null> {
  const { data, error } = await supabase.rpc("catalog_stats", { p_cp: cp });
  if (error || !data || typeof data !== "object") return null;
  return mapCatalogStatsRpc(data as Record<string, unknown>);
}

export async function fetchCatalogStats(
  supabase: SupabaseClient,
  cp: string | null = null
): Promise<CanonicalCatalogStats | null> {
  return rpcCatalogStats(supabase, cp);
}

/** RPC canónico: anon y, si falla, service role (home/marketing no deben depender del rol anon). */
export async function fetchCatalogStatsReliable(
  cp: string | null = null
): Promise<CanonicalCatalogStats | null> {
  const pub = createPublicClient();
  if (pub) {
    const fromAnon = await rpcCatalogStats(pub, cp);
    if (fromAnon) return fromAnon;
  }
  try {
    const admin = createAdminClient();
    return await rpcCatalogStats(admin, cp);
  } catch {
    return null;
  }
}