import type { OpportunityCardData } from "@/components/ui/OpportunityCard";
import {
  loadFeedShowcaseMetaCounts,
  loadMarketingFromFeedShowcase,
} from "@/lib/marketing/feed-showcase-marketing.server";
import { fetchCatalogStatsReliable } from "@/lib/catalog/fetch-catalog-stats.server";
import { primaryCatalogCount } from "@/lib/catalog/canonical-stats";

const CAROUSEL_LIMIT = 14;
const MARQUEE_TARGET = 22;

function dedupeCards(cards: OpportunityCardData[], limit: number): OpportunityCardData[] {
  const seen = new Set<string>();
  const seenPhoto = new Set<string>();
  const seenRoi = new Set<string>();
  const out: OpportunityCardData[] = [];
  for (const c of cards) {
    if (seen.has(c.id)) continue;
    const pk = c.photoUrl?.split("?")[0] ?? c.id;
    if (seenPhoto.has(pk)) continue;
    if (c.roiNet != null) {
      const roiKey = `${c.city ?? ""}:${Math.round(c.price / 1000)}:${c.roiNet.toFixed(1)}`;
      if (seenRoi.has(roiKey)) continue;
      seenRoi.add(roiKey);
    }
    seen.add(c.id);
    seenPhoto.add(pk);
    out.push(c);
    if (out.length >= limit) break;
  }
  return out;
}

export type SeoLandingShowcase = {
  listingsCount: number | null;
  verifiedCount: number;
  heroCards: OpportunityCardData[];
  carouselDiscount: OpportunityCardData[];
  carouselRoi: OpportunityCardData[];
  carouselLocal?: OpportunityCardData[];
  marqueeCards: OpportunityCardData[];
  featured?: OpportunityCardData;
  generatedAt: string;
  hasStrictVerified: boolean;
};

/**
 * Landings `/captacion/*`: solo `feed_showcase` (misma vitrina que la app).
 * Sin backfill del snapshot legacy (evita ROI repetidos y datos no verificados).
 */
export async function loadSeoLandingShowcase(opts?: {
  bankOnly?: boolean;
  ccaa?: string;
  cityIlike?: string;
  postalPrefix?: string;
}): Promise<SeoLandingShowcase> {
  const region = !!(opts?.postalPrefix || opts?.cityIlike);

  const [meta, byDiscount, byRoi, byScore, catalog] = await Promise.all([
    loadFeedShowcaseMetaCounts(),
    loadMarketingFromFeedShowcase({
      ...opts,
      limit: CAROUSEL_LIMIT * 2,
      orderBy: "discount",
    }),
    loadMarketingFromFeedShowcase({
      ...opts,
      limit: CAROUSEL_LIMIT * 2,
      orderBy: "roi",
    }),
    loadMarketingFromFeedShowcase({
      ...opts,
      limit: MARQUEE_TARGET,
      orderBy: "score",
    }),
    fetchCatalogStatsReliable(null),
  ]);

  const analyzedCount = catalog ? primaryCatalogCount(catalog) : meta.listingsCount;
  const showcaseCount = meta.showcaseCount > 0 ? meta.showcaseCount : meta.verifiedCount;

  const carouselDiscount = dedupeCards(byDiscount.cards, CAROUSEL_LIMIT);
  const carouselRoi = dedupeCards(byRoi.cards, CAROUSEL_LIMIT);
  const carouselLocal =
    region
      ? dedupeCards([...byRoi.cards, ...byDiscount.cards], CAROUSEL_LIMIT)
      : undefined;

  const marqueeCards = dedupeCards(
    [...carouselDiscount, ...carouselRoi, ...byScore.cards],
    MARQUEE_TARGET
  );

  const featured =
    carouselDiscount.find((c) => (c.discountPct ?? 0) >= 12 && (c.roiNet ?? 0) >= 5) ??
    carouselDiscount[0] ??
    carouselRoi[0];

  return {
    listingsCount: analyzedCount > 0 ? analyzedCount : null,
    verifiedCount: showcaseCount,
    heroCards: marqueeCards.slice(0, 3),
    carouselDiscount,
    carouselRoi,
    carouselLocal: carouselLocal && carouselLocal.length >= 4 ? carouselLocal : undefined,
    marqueeCards,
    featured,
    generatedAt: new Date().toISOString(),
    hasStrictVerified: showcaseCount > 0 && marqueeCards.length > 0,
  };
}