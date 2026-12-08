import { mapCatalogStatsRpc, primaryCatalogCount } from "@/lib/catalog/canonical-stats";
import { fetchCatalogStatsReliable } from "@/lib/catalog/fetch-catalog-stats.server";
import { getHomeSnapshot, type Snapshot } from "@/lib/marketing/snapshot";

export type HomePublicSnapshot = Snapshot & {
  catalog: ReturnType<typeof mapCatalogStatsRpc> | null;
};

/** Home marketing: tarjetas ISR + contador canónico `catalog_stats` (PR-A / G1). */
export async function getHomePublicSnapshot(): Promise<HomePublicSnapshot> {
  const snap = await getHomeSnapshot();
  let catalog: ReturnType<typeof mapCatalogStatsRpc> | null = null;
  let listingsCount = snap.listingsCount;

  const raw = await fetchCatalogStatsReliable(null);
  if (raw) {
    catalog = mapCatalogStatsRpc(raw);
    listingsCount = primaryCatalogCount(catalog);
  }

  return { ...snap, listingsCount, catalog };
}