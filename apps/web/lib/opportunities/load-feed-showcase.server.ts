import { createAdminClient } from "@/lib/supabase/admin";
import { unstable_cache } from "next/cache";
import {
  FEED_SHOWCASE_SELECT,
  feedShowcaseRowToCard,
  type FeedShowcaseRow,
} from "@/lib/opportunities/feed-showcase-row";
import type { OpportunityFeedListingCard } from "@/lib/opportunities/listing-row-to-feed-card";
import type { FeedCursor } from "@/lib/opportunities/feed-cursor";

export type FeedShowcasePage = {
  items: OpportunityFeedListingCard[];
  scanned: number;
  catalogListableTotal: number | null;
  exhausted: boolean;
  source: "feed_showcase";
};

const EMPTY: FeedShowcasePage = {
  items: [],
  scanned: 0,
  catalogListableTotal: null,
  exhausted: true,
  source: "feed_showcase",
};

function isMissingShowcase(message: string | undefined): boolean {
  const msg = (message ?? "").toLowerCase();
  return msg.includes("feed_showcase");
}

async function loadMeta(): Promise<{ listable: number | null; showcase: number | null }> {
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("feed_showcase_meta")
    .select("listable_count, showcase_count")
    .eq("id", 1)
    .maybeSingle();
  if (error || !data) return { listable: null, showcase: null };
  return {
    listable: data.listable_count != null ? Number(data.listable_count) : null,
    showcase: data.showcase_count != null ? Number(data.showcase_count) : null,
  };
}

const cachedMeta = unstable_cache(loadMeta, ["feed-showcase-meta-v1"], { revalidate: 60 });

async function loadShowcaseRows(limit: number, afterRank: number): Promise<FeedShowcaseRow[]> {
  const admin = createAdminClient();
  let q = admin
    .from("feed_showcase")
    .select(FEED_SHOWCASE_SELECT)
    .order("rank", { ascending: true })
    .limit(limit);
  if (afterRank > 0) q = q.gt("rank", afterRank);
  const { data, error } = await q;
  if (error) {
    if (isMissingShowcase(error.message)) return [];
    throw error;
  }
  return (data ?? []) as FeedShowcaseRow[];
}

// Carga todo el feed precalculado (mismo target que refresh_feed_showcase = 10.000).
const cachedFirstPage = unstable_cache(
  async () => loadShowcaseRows(10000, 0),
  ["feed-showcase-rows-v2"],
  { revalidate: 60 }
);

export async function loadFeedShowcasePage(opts: {
  limit: number;
  offset?: number;
  cursor?: FeedCursor | null;
}): Promise<FeedShowcasePage | null> {
  const limit = Math.max(1, Math.min(100, opts.limit));
  const offset = opts.offset ?? 0;

  try {
    const [meta, all] = await Promise.all([cachedMeta(), cachedFirstPage()]);
    if (!all.length) return null;

    let start = offset;
    if (opts.cursor) {
      const idx = all.findIndex((r) => String(r.listing_id) === opts.cursor!.id);
      start = idx >= 0 ? idx + 1 : all.length;
    }

    const slice = all.slice(start, start + limit);
    if (!slice.length && start > 0) return { ...EMPTY, catalogListableTotal: meta.listable };

    return {
      items: slice.map(feedShowcaseRowToCard),
      scanned: all.length,
      catalogListableTotal: meta.listable ?? meta.showcase,
      exhausted: start + slice.length >= all.length,
      source: "feed_showcase",
    };
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    if (isMissingShowcase(message)) return null;
    throw e;
  }
}
