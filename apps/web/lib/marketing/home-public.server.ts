import { mapCatalogStatsRpc, primaryCatalogCount } from "@/lib/catalog/canonical-stats";
import { fetchCatalogStats } from "@/lib/catalog/fetch-catalog-stats.server";
import { getHomeSnapshot, type Snapshot } from "@/lib/marketing/snapshot";
import { createPublicClient } from "@/lib/supabase/public";

export type HomePublicSnapshot = Snapshot & {
  catalog: ReturnType<typeof mapCatalogStatsRpc> | null;
};

/** Home marketing: tarjetas ISR + contador canónico `catalog_stats` (PR-A / G1). */
export async function getHomePublicSnapshot(): Promise<HomePublicSnapshot> {
  const [snap, supabase] = await Promise.all([getHomeSnapshot(), Promise.resolve(createPublicClient())]);
  let catalog: ReturnType<typeof mapCatalogStatsRpc> | null = null;
  let listingsCount = snap.listingsCount;

  if (supabase) {
    const raw = await fetchCatalogStats(supabase, null);
    if (raw) {
      catalog = mapCatalogStatsRpc(raw);
      listingsCount = primaryCatalogCount(catalog);
    }
  }

  return { ...snap, listingsCount, catalog };
}