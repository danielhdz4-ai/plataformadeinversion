import type { CanonicalCatalogStats } from "@/lib/catalog/canonical-stats";
import { primaryCatalogCount } from "@/lib/catalog/canonical-stats";
import { unstable_noStore as noStore } from "next/cache";
import {
  fetchCatalogStatsLiteFallback,
  fetchCatalogStatsReliable,
} from "@/lib/catalog/fetch-catalog-stats.server";
import { getHomeSnapshot, type Snapshot } from "@/lib/marketing/snapshot";

export type HomePublicSnapshot = Snapshot & {
  catalog: CanonicalCatalogStats | null;
};

function catalogHasVisibleKpis(c: CanonicalCatalogStats): boolean {
  return c.withAnalysis > 0 || c.saleActiveTotal > 0 || c.verifiedDiscount > 0;
}

/** Home marketing: tarjetas ISR + contador canónico `catalog_stats` (PR-A / G1). */
export async function resolveMarketingCatalogStats(): Promise<CanonicalCatalogStats | null> {
  noStore();
  let catalog = await fetchCatalogStatsReliable(null);
  if (!catalog || !catalogHasVisibleKpis(catalog)) {
    const lite = await fetchCatalogStatsLiteFallback();
    if (lite && catalogHasVisibleKpis(lite)) catalog = lite;
  }
  return catalog && catalogHasVisibleKpis(catalog) ? catalog : null;
}

/** Home marketing: tarjetas ISR + contador canónico `catalog_stats` (PR-A / G1). */
export async function getHomePublicSnapshot(): Promise<HomePublicSnapshot> {
  const snap = await getHomeSnapshot();
  let listingsCount = snap.listingsCount;

  const catalog = await resolveMarketingCatalogStats();
  if (catalog) {
    listingsCount = primaryCatalogCount(catalog);
  } else if (listingsCount != null && listingsCount > 0) {
    // Sin RPC: no mostramos la franja KPI en 0; el hero sigue con listingsCount del snapshot.
    return { ...snap, listingsCount, catalog: null };
  }

  return { ...snap, listingsCount, catalog };
}