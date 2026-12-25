import type { OpportunityCardData } from "@/components/ui/OpportunityCard";
import { isBankServicerPortal } from "@/lib/listing/bank-portals";
import { computeDealNumbers } from "@/lib/listing/deal-numbers";
import { isShowcaseRowAllowed } from "@/lib/listing/showcase-exclusions";
import { listingSeenWithinShowcaseWindow } from "@/lib/listing/showcase-freshness";
import {
  FEED_SHOWCASE_SELECT,
  feedShowcaseRowToCard,
  type FeedShowcaseRow,
} from "@/lib/opportunities/feed-showcase-row";
import { createAdminClient } from "@/lib/supabase/admin";
import { unstable_cache } from "next/cache";
import {
  PROGRAMMATIC_ROI_NET_MAX,
  PROGRAMMATIC_ROI_NET_MIN,
} from "@/lib/seo/programmatic/constants";
import { slugifyMunicipio } from "@/lib/seo/programmatic/provinces";

export type IndexedShowcaseCard = OpportunityCardData & {
  listingId: string;
  postalPrefix: string;
  municipioSlug: string;
  municipioName: string;
  sqm: number | null;
  sourcePortal: string | null;
  bankPortal: boolean;
};

async function loadAllShowcaseRows(): Promise<FeedShowcaseRow[]> {
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("feed_showcase")
    .select(FEED_SHOWCASE_SELECT)
    .order("rank", { ascending: true })
    .limit(2500);
  if (error || !data?.length) return [];
  return (data as FeedShowcaseRow[])
    .filter((r) => r.verified)
    .filter((r) => listingSeenWithinShowcaseWindow(r.scraped_at))
    .filter(isShowcaseRowAllowed);
}

function rowToIndexedCard(row: FeedShowcaseRow): IndexedShowcaseCard | null {
  const feed = feedShowcaseRowToCard(row);
  if (
    !feed.thumbnailUrl ||
    feed.discountPct == null ||
    feed.discountPct <= 0 ||
    feed.roi == null ||
    feed.roi <= 0 ||
    feed.score == null ||
    feed.valuationMid == null ||
    feed.rentEst == null ||
    !feed.city
  ) {
    return null;
  }
  const cp = (row.postal_code ?? "").replace(/\D/g, "").slice(0, 5);
  const postalPrefix = cp.slice(0, 2);
  if (postalPrefix.length !== 2) return null;
  const deal = computeDealNumbers({
    price: feed.price,
    rentMonthly: feed.rentEst,
  });
  const roiNet = deal.netYieldPct != null ? Math.round(deal.netYieldPct * 10) / 10 : null;
  if (roiNet == null) return null;
  return {
    id: feed.id,
    listingId: feed.id,
    href: `/app/listings/${feed.id}`,
    title: feed.title,
    city: feed.city,
    photoUrl: feed.thumbnailUrl,
    price: feed.price,
    valuation: feed.valuationMid,
    discountPct: feed.discountPct,
    roiNet,
    score: feed.score,
    sqm: feed.sqm,
    bedrooms: feed.bedrooms,
    bathrooms: feed.bathrooms,
    daysAgo: null,
    sourceUrl: feed.sourceUrl ?? null,
    postalPrefix,
    municipioSlug: slugifyMunicipio(feed.city),
    municipioName: feed.city.trim(),
    sourcePortal: row.source_portal ?? null,
    bankPortal: isBankServicerPortal(row.source_portal),
  };
}

const cachedIndex = unstable_cache(
  async () => {
    const rows = await loadAllShowcaseRows();
    const cards = rows.map(rowToIndexedCard).filter((c): c is IndexedShowcaseCard => c != null);
    return { cards, at: new Date().toISOString() };
  },
  ["programmatic-showcase-index-v1"],
  { revalidate: 86_400 }
);

export async function getProgrammaticShowcasePool(): Promise<{
  cards: IndexedShowcaseCard[];
  at: string;
}> {
  return cachedIndex();
}

export function filterCards(
  cards: IndexedShowcaseCard[],
  opts: {
    postalPrefix?: string;
    municipioSlug?: string;
    bankOnly?: boolean;
    roiNetMin?: number;
    roiNetMax?: number;
    priceMax?: number;
  }
): IndexedShowcaseCard[] {
  let out = cards;
  if (opts.postalPrefix) out = out.filter((c) => c.postalPrefix === opts.postalPrefix);
  if (opts.municipioSlug) out = out.filter((c) => c.municipioSlug === opts.municipioSlug);
  if (opts.bankOnly) out = out.filter((c) => c.bankPortal);
  if (opts.priceMax != null) out = out.filter((c) => c.price <= opts.priceMax!);
  const roiMin = opts.roiNetMin ?? null;
  const roiMax = opts.roiNetMax ?? PROGRAMMATIC_ROI_NET_MAX;
  if (roiMin != null) {
    out = out.filter((c) => (c.roiNet ?? 0) >= roiMin && (c.roiNet ?? 0) <= roiMax);
  }
  return out;
}

export function overlapRatio(a: string[], b: string[]): number {
  if (!a.length || !b.length) return 0;
  const setB = new Set(b);
  let inter = 0;
  for (const id of a) if (setB.has(id)) inter += 1;
  return inter / Math.min(a.length, b.length);
}