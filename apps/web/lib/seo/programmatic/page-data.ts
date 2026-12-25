import { fetchCatalogStatsReliable } from "@/lib/catalog/fetch-catalog-stats.server";
import { primaryCatalogCount } from "@/lib/catalog/canonical-stats";
import { loadFeedShowcaseMetaCounts } from "@/lib/marketing/feed-showcase-marketing.server";
import type { OpportunityCardData } from "@/components/ui/OpportunityCard";
import {
  PROGRAMMATIC_OPEN_CARDS,
  PROGRAMMATIC_MIN_VERIFIED,
} from "@/lib/seo/programmatic/constants";
import type { ProgrammaticPageRef } from "@/lib/seo/programmatic/registry";
import {
  filterCards,
  getProgrammaticShowcasePool,
  type IndexedShowcaseCard,
} from "@/lib/seo/programmatic/showcase-pool";
import { provinceBySlug } from "@/lib/seo/programmatic/provinces";
import { PROGRAMMATIC_ROI_NET_MIN } from "@/lib/seo/programmatic/constants";

export type MunicipioStats = {
  verifiedCount: number;
  avgPrice: number | null;
  avgSqmPrice: number | null;
  avgDiscountPct: number | null;
  avgRoiNet: number | null;
  bankSharePct: number | null;
  portalSharePct: number | null;
  showcaseTotal: number | null;
  analyzedTotal: number | null;
};

function avg(nums: number[]): number | null {
  if (!nums.length) return null;
  return Math.round((nums.reduce((a, b) => a + b, 0) / nums.length) * 10) / 10;
}

export function computeMunicipioStats(list: IndexedShowcaseCard[]): MunicipioStats {
  const prices = list.map((c) => c.price);
  const eurM2 = list
    .filter((c) => c.sqm != null && c.sqm > 0)
    .map((c) => c.price / (c.sqm as number));
  const discounts = list.map((c) => c.discountPct ?? 0).filter((d) => d > 0);
  const rois = list.map((c) => c.roiNet ?? 0).filter((r) => r > 0);
  const banks = list.filter((c) => c.bankPortal).length;
  const portals = list.length - banks;
  return {
    verifiedCount: list.length,
    avgPrice: avg(prices),
    avgSqmPrice: avg(eurM2),
    avgDiscountPct: avg(discounts),
    avgRoiNet: avg(rois),
    bankSharePct: list.length > 0 ? Math.round((banks / list.length) * 100) : null,
    portalSharePct: list.length > 0 ? Math.round((portals / list.length) * 100) : null,
    showcaseTotal: null,
    analyzedTotal: null,
  };
}

export async function loadProgrammaticPageData(
  page: ProgrammaticPageRef
): Promise<{
  cards: OpportunityCardData[];
  openCards: OpportunityCardData[];
  lockedCount: number;
  stats: MunicipioStats;
  municipioName: string | null;
  qualifies: boolean;
}> {
  const { cards: pool } = await getProgrammaticShowcasePool();
  const prov = provinceBySlug(page.provincia);
  let list = pool.filter((c) => page.listingIds.includes(c.listingId));

  if (page.kind === "pisos-banco-municipio") {
    list = filterCards(list, { bankOnly: true });
  } else if (page.kind === "pisos-rentables-municipio") {
    list = filterCards(list, { roiNetMin: PROGRAMMATIC_ROI_NET_MIN });
  } else if (page.kind === "pisos-baratos-precio" && page.priceMax) {
    list = filterCards(list, { priceMax: page.priceMax });
  } else if (page.municipio) {
    list = filterCards(list, { municipioSlug: page.municipio });
  } else if (prov) {
    list = filterCards(list, { postalPrefix: prov.postalPrefix });
  }

  list.sort((a, b) => (b.score ?? 0) - (a.score ?? 0));

  const [meta, catalog] = await Promise.all([
    loadFeedShowcaseMetaCounts(),
    fetchCatalogStatsReliable(null),
  ]);
  const stats = computeMunicipioStats(list);
  stats.showcaseTotal = meta.showcaseCount > 0 ? meta.showcaseCount : null;
  stats.analyzedTotal = catalog ? primaryCatalogCount(catalog) : meta.listingsCount || null;

  const asCards: OpportunityCardData[] = list.map(({ listingId, ...rest }) => rest);
  const openCards = asCards.slice(0, PROGRAMMATIC_OPEN_CARDS);
  const lockedCount = Math.max(0, asCards.length - openCards.length);
  const municipioName = page.municipio ? list[0]?.municipioName ?? null : null;

  return {
    cards: asCards,
    openCards,
    lockedCount,
    stats,
    municipioName,
    qualifies: list.length >= PROGRAMMATIC_MIN_VERIFIED,
  };
}