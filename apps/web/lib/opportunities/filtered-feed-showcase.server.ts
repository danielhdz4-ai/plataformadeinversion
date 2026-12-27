import { createAdminClient } from "@/lib/supabase/admin";
import {
  cardMatchesServerFeedFilters,
  type ServerFeedFilters,
} from "@/lib/listing/feed-filters-server";
import {
  FEED_SHOWCASE_SELECT,
  feedShowcaseRowToCard,
  type FeedShowcaseRow,
} from "@/lib/opportunities/feed-showcase-row";
import type { OpportunityFeedListingCard } from "@/lib/opportunities/listing-row-to-feed-card";
import {
  encodeFeedCursor,
  rowAfterFeedCursor,
  type FeedCursor,
} from "@/lib/opportunities/feed-cursor";
import { listingSeenWithinShowcaseWindow } from "@/lib/listing/showcase-freshness";
import { isShowcaseRowAllowed } from "@/lib/listing/showcase-exclusions";

const MAX_SCAN_ROWS = 2500;

function toFilterShape(c: OpportunityFeedListingCard) {
  return {
    id: c.id,
    price: c.price,
    sqm: c.sqm,
    bedrooms: c.bedrooms,
    bathrooms: c.bathrooms,
    sourcePortal: c.sourcePortal,
    scrapedAt: c.scrapedAt,
    roi: c.roi,
    discountPct: c.discountPct,
    score: c.score,
  };
}

async function loadListingSeenMap(ids: string[]): Promise<Map<string, { scraped_at: string | null; last_seen_at: string | null }>> {
  const out = new Map<string, { scraped_at: string | null; last_seen_at: string | null }>();
  const admin = createAdminClient();
  for (let i = 0; i < ids.length; i += 50) {
    const chunk = ids.slice(i, i + 50);
    const { data } = await admin
      .from("listings")
      .select("id, scraped_at, last_seen_at")
      .in("id", chunk)
      .eq("status", "active");
    for (const r of data ?? []) {
      out.set(String(r.id), { scraped_at: r.scraped_at ?? null, last_seen_at: r.last_seen_at ?? null });
    }
  }
  return out;
}

async function loadAllShowcaseCards(): Promise<OpportunityFeedListingCard[]> {
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("feed_showcase")
    .select(FEED_SHOWCASE_SELECT)
    .order("rank", { ascending: true })
    .limit(MAX_SCAN_ROWS);
  if (error || !data?.length) return [];
  const raw = data as FeedShowcaseRow[];
  const seenMap = await loadListingSeenMap(raw.map((r) => String(r.listing_id)));
  const rows = raw.filter((r) => {
    if (!isShowcaseRowAllowed(r)) return false;
    const seen = seenMap.get(String(r.listing_id));
    if (!seen) return false;
    return listingSeenWithinShowcaseWindow(seen.scraped_at ?? r.scraped_at, seen.last_seen_at);
  });
  return rows.map(feedShowcaseRowToCard);
}

export type FilteredFeedShowcaseResult = {
  items: OpportunityFeedListingCard[];
  totalQualified: number;
  hasMore: boolean;
  nextCursor: string | null;
};

export async function loadFilteredFeedShowcasePage(opts: {
  limit: number;
  cursor?: FeedCursor | null;
  filters: ServerFeedFilters;
}): Promise<FilteredFeedShowcaseResult> {
  const all = await loadAllShowcaseCards();
  const matching = all.filter((c) => cardMatchesServerFeedFilters(toFilterShape(c), opts.filters));

  const pool = opts.cursor
    ? matching.filter((c) =>
        rowAfterFeedCursor({ score: c.score ?? -1, id: c.id }, opts.cursor!)
      )
    : matching;

  const page = pool.slice(0, opts.limit);
  const last = page.at(-1);
  const hasMore = pool.length > opts.limit;
  const nextCursor =
    last && hasMore
      ? encodeFeedCursor({ score: last.score ?? -1, id: last.id })
      : null;

  const hasNext = Boolean(nextCursor);

  return {
    items: page,
    totalQualified: matching.length,
    hasMore: hasNext,
    nextCursor,
  };
}