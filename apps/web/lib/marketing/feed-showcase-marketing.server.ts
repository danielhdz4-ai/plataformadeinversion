import type { OpportunityCardData } from "@/components/ui/OpportunityCard";
import { isBankServicerPortal } from "@/lib/listing/bank-portals";
import { explainOpportunityScore } from "@/lib/listing/opportunity-score-breakdown";
import {
  FEED_SHOWCASE_SELECT,
  feedShowcaseRowToCard,
  type FeedShowcaseRow,
} from "@/lib/opportunities/feed-showcase-row";
import { listingSeenWithinShowcaseWindow } from "@/lib/listing/showcase-freshness";
import { isShowcaseRowAllowed } from "@/lib/listing/showcase-exclusions";
import { createAdminClient } from "@/lib/supabase/admin";

export type MarketingShowcaseOpts = {
  limit?: number;
  orderBy?: "discount" | "score" | "roi";
  bankOnly?: boolean;
  ccaa?: string;
  cityIlike?: string;
  postalPrefix?: string;
};

function daysSince(iso: string | null): number | null {
  if (!iso) return null;
  const t = Date.parse(iso);
  return Number.isFinite(t) ? Math.max(0, Math.floor((Date.now() - t) / 86_400_000)) : null;
}

function rowToOpportunityCard(row: FeedShowcaseRow): OpportunityCardData | null {
  if (!row.verified) return null;
  const feed = feedShowcaseRowToCard(row);
  if (
    !feed.thumbnailUrl ||
    feed.discountPct == null ||
    feed.discountPct <= 0 ||
    feed.roi == null ||
    feed.roi <= 0 ||
    feed.score == null ||
    feed.valuationMid == null ||
    feed.rentEst == null
  ) {
    return null;
  }
  const age = daysSince(row.scraped_at);
  const breakdown = explainOpportunityScore({
    discountPct: feed.discountPct,
    grossRoiPct: feed.roi,
    vsCpPct: null,
    scrapedAgeDays: age,
    rentConfidence: row.rent_confidence ?? null,
  });
  return {
    id: feed.id,
    href: `/app/listings/${feed.id}`,
    title: feed.title,
    city: feed.city ?? null,
    photoUrl: feed.thumbnailUrl,
    price: feed.price,
    valuation: feed.valuationMid,
    discountPct: feed.discountPct,
    roiNet: feed.roi,
    score: feed.score,
    sqm: feed.sqm,
    bedrooms: feed.bedrooms,
    bathrooms: feed.bathrooms,
    daysAgo: age,
    sourceUrl: feed.sourceUrl ?? null,
    scoreParts: breakdown?.parts,
  };
}

function matchesRegion(
  row: FeedShowcaseRow,
  opts: Pick<MarketingShowcaseOpts, "ccaa" | "cityIlike" | "postalPrefix">
): boolean {
  if (opts.postalPrefix) {
    const cp = (row.postal_code ?? "").trim();
    if (!cp.startsWith(opts.postalPrefix)) return false;
  }
  if (opts.cityIlike) {
    const city = (row.city ?? "").toLowerCase();
    if (!city.includes(opts.cityIlike.replace(/%/g, "").toLowerCase())) return false;
  }
  if (opts.ccaa) {
    return true;
  }
  return true;
}

export async function loadFeedShowcaseMetaCounts(): Promise<{
  showcaseCount: number;
  verifiedCount: number;
  listingsCount: number;
}> {
  const admin = createAdminClient();
  const { data } = await admin.from("feed_showcase_meta").select("showcase_count, verified_count, listings_count").eq("id", 1).maybeSingle();
  return {
    showcaseCount: Number(data?.showcase_count) || 0,
    verifiedCount: Number(data?.verified_count) || 0,
    listingsCount: Number(data?.listings_count) || 0,
  };
}

/** Misma vitrina que `/api/opportunities?showcase=1` — sin backfill de snapshot legacy. */
export async function loadMarketingFromFeedShowcase(
  opts: MarketingShowcaseOpts = {}
): Promise<{ cards: OpportunityCardData[]; totalInShowcase: number }> {
  const admin = createAdminClient();
  const { data, error } = await admin.from("feed_showcase").select(FEED_SHOWCASE_SELECT).order("rank", { ascending: true }).limit(800);
  if (error || !data?.length) {
    const meta = await loadFeedShowcaseMetaCounts();
    return { cards: [], totalInShowcase: meta.showcaseCount };
  }
  let rows = (data as FeedShowcaseRow[])
    .filter((r) => listingSeenWithinShowcaseWindow(r.scraped_at))
    .filter(isShowcaseRowAllowed);
  if (opts.bankOnly) {
    rows = rows.filter((r) => isBankServicerPortal(r.source_portal));
  }
  rows = rows.filter((r) => matchesRegion(r, opts));
  const cards = rows.map(rowToOpportunityCard).filter((c): c is OpportunityCardData => c != null);

  const order = opts.orderBy ?? "score";
  cards.sort((a, b) => {
    if (order === "discount") return (b.discountPct ?? 0) - (a.discountPct ?? 0);
    if (order === "roi") return (b.roiNet ?? 0) - (a.roiNet ?? 0);
    return (b.score ?? 0) - (a.score ?? 0);
  });

  const limit = opts.limit ?? 12;
  const meta = await loadFeedShowcaseMetaCounts();
  return { cards: cards.slice(0, limit), totalInShowcase: meta.showcaseCount || cards.length };
}