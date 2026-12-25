import { createAdminClient } from "@/lib/supabase/admin";
import { unstable_cache } from "next/cache";
import {
  FEED_SHOWCASE_SELECT,
  feedShowcaseRowToCard,
  type FeedShowcaseRow,
} from "@/lib/opportunities/feed-showcase-row";
import type { OpportunityFeedListingCard } from "@/lib/opportunities/listing-row-to-feed-card";
import type { FeedCursor } from "@/lib/opportunities/feed-cursor";
import { isShowcaseRowAllowed } from "@/lib/listing/showcase-exclusions";
import { listingSeenWithinShowcaseWindow } from "@/lib/listing/showcase-freshness";

export type FeedShowcasePage = {
  items: OpportunityFeedListingCard[];
  scanned: number;
  catalogListableTotal: number | null;
  exhausted: boolean;
  /** Último rank consumido en esta página (cursor para la siguiente). */
  nextRank?: number;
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
  let showcase =
    data.showcase_count != null ? Number(data.showcase_count) : null;
  try {
    const { count } = await admin
      .from("feed_showcase")
      .select("listing_id", { count: "exact", head: true });
    if (count != null) {
      showcase = showcase != null ? Math.min(showcase, count) : count;
    }
  } catch {
    /* fallback meta */
  }
  return {
    listable: data.listable_count != null ? Number(data.listable_count) : null,
    showcase,
  };
}

const cachedMeta = unstable_cache(loadMeta, ["feed-showcase-meta-v1"], { revalidate: 60 });

const showcaseRowsMem = new Map<string, { at: number; rows: FeedShowcaseRow[] }>();
const SHOWCASE_MEM_MS = 120_000;

/** Vitrina precalculada puede quedar desfasada tras `archive_stale_active_sales`. */
async function filterStillActiveShowcaseRows(rows: FeedShowcaseRow[]): Promise<FeedShowcaseRow[]> {
  if (!rows.length) return rows;
  const admin = createAdminClient();
  const ids = rows.map((r) => r.listing_id);
  const { data, error } = await admin.from("listings").select("id").in("id", ids).eq("status", "active");
  if (error) return rows;
  const live = new Set((data ?? []).map((r) => String(r.id)));
  return rows.filter((r) => live.has(String(r.listing_id))).filter(isShowcaseRowAllowed);
}

async function loadShowcaseRows(limit: number, afterRank: number): Promise<FeedShowcaseRow[]> {
  const memKey = `${afterRank}:${limit}`;
  const hit = showcaseRowsMem.get(memKey);
  if (hit && Date.now() - hit.at < SHOWCASE_MEM_MS) return hit.rows;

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
  const rows = await filterStillActiveShowcaseRows((data ?? []) as FeedShowcaseRow[]);
  if (showcaseRowsMem.size > 32) showcaseRowsMem.clear();
  showcaseRowsMem.set(memKey, { at: Date.now(), rows });
  return rows;
}

async function loadShowcaseRowsByOffset(offset: number, limit: number): Promise<FeedShowcaseRow[]> {
  const admin = createAdminClient();
  const from = Math.max(0, offset);
  const to = from + Math.max(1, limit) - 1;
  const { data, error } = await admin
    .from("feed_showcase")
    .select(FEED_SHOWCASE_SELECT)
    .order("rank", { ascending: true })
    .range(from, to);
  if (error) {
    if (isMissingShowcase(error.message)) return [];
    throw error;
  }
  return filterStillActiveShowcaseRows((data ?? []) as FeedShowcaseRow[]);
}

export type FeedShowcaseCursor = FeedCursor & { rank?: number };

async function rankAfterCursor(cursor: FeedShowcaseCursor): Promise<number | null> {
  if (typeof cursor.rank === "number" && Number.isFinite(cursor.rank)) return cursor.rank;
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("feed_showcase")
    .select("rank")
    .eq("listing_id", cursor.id)
    .maybeSingle();
  if (error || !data) return null;
  return Number(data.rank);
}

/** Primera página nacional (gate + home): solo 100 filas, sin cargar 10k. */
const cachedFirstPage = unstable_cache(
  async () => loadShowcaseRows(100, 0),
  ["feed-showcase-first-100-v6-active"],
  { revalidate: 120 }
);

const cachedShowcaseAfter = (afterRank: number, limit: number) =>
  unstable_cache(
    async () => loadShowcaseRows(limit, afterRank),
    [`feed-showcase-after-${afterRank}-lim-${limit}-v1`],
    { revalidate: 120 }
  );

export async function loadFeedShowcasePage(opts: {
  limit: number;
  offset?: number;
  cursor?: FeedShowcaseCursor | null;
}): Promise<FeedShowcasePage | null> {
  const limit = Math.max(1, Math.min(100, opts.limit));
  const offset = opts.offset ?? 0;

  try {
    const meta = await cachedMeta();
    const scanned = meta.showcase ?? meta.listable ?? 0;

    let rows: FeedShowcaseRow[];
    if (!opts.cursor && offset === 0 && limit <= 100) {
      const all = await cachedFirstPage();
      rows = all.slice(0, limit);
    } else if (opts.cursor) {
      const after = (await rankAfterCursor(opts.cursor)) ?? Number.MAX_SAFE_INTEGER;
      if (after < 700 && limit <= 100) {
        rows = await cachedShowcaseAfter(after, limit)();
      } else {
        rows = await loadShowcaseRows(limit, after);
      }
    } else if (offset > 0) {
      rows = await loadShowcaseRowsByOffset(offset, limit);
    } else {
      rows = await loadShowcaseRows(limit, 0);
    }

    if (!rows.length) {
      return offset > 0 || opts.cursor
        ? { ...EMPTY, scanned, catalogListableTotal: meta.listable ?? meta.showcase }
        : null;
    }
    const lastRow = rows[rows.length - 1]!;
    const nextCursorRank = typeof lastRow.rank === "number" ? lastRow.rank : undefined;

    const atEnd = rows.length < limit;

    const freshRows = rows.filter((r) => listingSeenWithinShowcaseWindow(r.scraped_at));
    return {
      items: freshRows.map(feedShowcaseRowToCard),
      scanned,
      catalogListableTotal: meta.listable ?? meta.showcase,
      exhausted: atEnd,
      nextRank: typeof nextCursorRank === "number" ? nextCursorRank : undefined,
      source: "feed_showcase",
    };
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    if (isMissingShowcase(message)) return null;
    throw e;
  }
}