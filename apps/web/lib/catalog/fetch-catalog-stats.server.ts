import { mapCatalogStatsRpc, type CanonicalCatalogStats } from "@/lib/catalog/canonical-stats";
import { createAdminClient } from "@/lib/supabase/admin";
import { createPublicClient } from "@/lib/supabase/public";
import type { SupabaseClient } from "@supabase/supabase-js";

let lastGoodCatalogStats: CanonicalCatalogStats | null = null;

async function fetchCatalogStatsSnapshot(
  supabase: SupabaseClient
): Promise<CanonicalCatalogStats | null> {
  const { data, error } = await supabase
    .from("catalog_stats_snapshot")
    .select(
      "sale_active_total, with_analysis, verified_discount, new_7d, opportunities_qualified, municipalities, refreshed_at"
    )
    .eq("id", 1)
    .maybeSingle();
  if (error || !data) return null;
  return {
    saleActiveTotal: Number(data.sale_active_total) || 0,
    withAnalysis: Number(data.with_analysis) || 0,
    verifiedDiscount: Number(data.verified_discount) || 0,
    new7d: Number(data.new_7d) || 0,
    opportunitiesQualified: Number(data.opportunities_qualified) || 0,
    municipalities: Number(data.municipalities) || 0,
  };
}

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
  if (!cp) {
    try {
      const admin = createAdminClient();
      const snap = await fetchCatalogStatsSnapshot(admin);
      if (snap && snap.municipalities > 0) {
        lastGoodCatalogStats = snap;
        return snap;
      }
    } catch {
      /* tabla opcional hasta migrar */
    }
  }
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
    const snap = await fetchCatalogStatsSnapshot(admin);
    if (snap && snap.municipalities > 0) {
      lastGoodCatalogStats = snap;
      return snap;
    }
    const [saleRes, analysisRes, verifiedRes, metaRes, newRes] = await Promise.all([
      saleQ(),
      saleQ().not("opportunity_score", "is", null).gt("opportunity_score", 0),
      saleQ().eq("opportunity_discount_verified", true),
      admin.from("feed_showcase_meta").select("showcase_count").eq("id", 1).maybeSingle(),
      admin
        .from("feed_showcase")
        .select("listing_id", { count: "exact", head: true })
        .eq("verified", true)
        .gte("scraped_at", since7d),
    ]);
    if (saleRes.error) return null;
    const prior = peekLastGoodCatalogStats();
    const showcase = metaRes.data?.showcase_count != null ? Number(metaRes.data.showcase_count) : 0;
    let new7d = newRes.count ?? 0;
    if (showcase > 0 && new7d > showcase) new7d = showcase;
    const body: CanonicalCatalogStats = {
      saleActiveTotal: saleRes.count ?? 0,
      withAnalysis: analysisRes.count ?? 0,
      verifiedDiscount: verifiedRes.count ?? 0,
      new7d,
      opportunitiesQualified: showcase || prior?.opportunitiesQualified || 0,
      municipalities: prior?.municipalities ?? snap?.municipalities ?? 0,
    };
    lastGoodCatalogStats = body;
    return body;
  } catch {
    return null;
  }
}