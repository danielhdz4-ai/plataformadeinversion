import { mapCatalogStatsRpc, type CanonicalCatalogStats } from "@/lib/catalog/canonical-stats";
import { createAdminClient } from "@/lib/supabase/admin";
import { createPublicClient } from "@/lib/supabase/public";
import type { SupabaseClient } from "@supabase/supabase-js";

let lastGoodCatalogStats: CanonicalCatalogStats | null = null;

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
    if (fromAnon) {
      if (!cp) lastGoodCatalogStats = fromAnon;
      return fromAnon;
    }
  }
  try {
    const admin = createAdminClient();
    const fromAdmin = await rpcCatalogStats(admin, cp);
    if (fromAdmin) {
      if (!cp) lastGoodCatalogStats = fromAdmin;
      return fromAdmin;
    }
  } catch {
    // timeout / cold start
  }
  return cp ? null : lastGoodCatalogStats;
}

export function peekLastGoodCatalogStats(): CanonicalCatalogStats | null {
  return lastGoodCatalogStats;
}

/** Fallback rápido (COUNT) cuando `catalog_stats` RPC hace timeout bajo carga. */
export async function fetchCatalogStatsLiteFallback(): Promise<CanonicalCatalogStats | null> {
  try {
    const admin = createAdminClient();
    const saleQ = () =>
      admin
        .from("listings")
        .select("id", { count: "exact", head: true })
        .eq("status", "active")
        .eq("operation", "sale");
    const since7d = new Date(Date.now() - 7 * 86400000).toISOString();
    const [saleRes, analysisRes, verifiedRes, qualifiedRes, newRes] = await Promise.all([
      saleQ(),
      saleQ().not("opportunity_score", "is", null).gt("opportunity_score", 0),
      saleQ().eq("opportunity_discount_verified", true),
      saleQ().eq("is_listable", true),
      saleQ().gte("scraped_at", since7d),
    ]);
    if (saleRes.error) return null;
    const prior = peekLastGoodCatalogStats();
    const body: CanonicalCatalogStats = {
      saleActiveTotal: saleRes.count ?? 0,
      withAnalysis: analysisRes.count ?? 0,
      verifiedDiscount: verifiedRes.count ?? 0,
      new7d: newRes.count ?? prior?.new7d ?? 0,
      opportunitiesQualified: qualifiedRes.count ?? 0,
      municipalities: prior?.municipalities ?? 0,
    };
    lastGoodCatalogStats = body;
    return body;
  } catch {
    return null;
  }
}