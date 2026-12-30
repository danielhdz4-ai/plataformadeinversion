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
import { passesShowcaseSurfacePolicy } from "@/lib/listing/showcase-surface-policy";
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

async function loadMeta(): Promise<{
  listable: number | null;
  showcase: number | null;
  verified: number | null;
}> {
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("feed_showcase_meta")
    .select("listable_count, showcase_count, verified_count")
    .eq("id", 1)
    .maybeSingle();
  if (error || !data) return { listable: null, showcase: null, verified: null };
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
    verified: data.verified_count != null ? Number(data.verified_count) : null,
  };
}

type ListingSeen = { scraped_at: string | null; last_seen_at: string | null };

function rowSeenFresh(row: FeedShowcaseRow, seen: ListingSeen | undefined): boolean {
  return listingSeenWithinShowcaseWindow(
    seen?.scraped_at ?? row.scraped_at,
    seen?.last_seen_at ?? null
  );
}

async function loadListingSeenMap(ids: string[]): Promise<Map<string, ListingSeen>> {
  const out = new Map<string, ListingSeen>();
  if (!ids.length) return out;
  const admin = createAdminClient();
  const CHUNK = 50;
  for (let i = 0; i < ids.length; i += CHUNK) {
    const chunk = ids.slice(i, i + CHUNK);
    const { data, error } = await admin
      .from("listings")
      .select("id, scraped_at, last_seen_at")
      .in("id", chunk)
      .eq("status", "active");
    if (error) continue;
    for (const r of data ?? []) {
      out.set(String(r.id), {
        scraped_at: r.scraped_at ?? null,
        last_seen_at: r.last_seen_at ?? null,
      });
    }
  }
  return out;
}

/** Filas vitrina aún activas y navegables (alineado con `refresh_feed_showcase`). */
export async function countNavigableShowcaseVerified(): Promise<number> {
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("feed_showcase")
    .select(FEED_SHOWCASE_SELECT)
    .eq("verified", true)
    .order("rank", { ascending: true })
    .limit(500);
  if (error || !data?.length) return 0;
  const rows = (data as FeedShowcaseRow[]).filter(isShowcaseRowAllowed);
  const seenMap = await loadListingSeenMap(rows.map((r) => String(r.listing_id)));
  return rows
    .filter((r) => rowSeenFresh(r, seenMap.get(String(r.listing_id))))
    .filter((r) => passesShowcaseSurfacePolicy(r)).length;
}

const cachedNavigableVerified = unstable_cache(
  countNavigableShowcaseVerified,
  ["feed-showcase-navigable-verified-v2-surface"],
  { revalidate: 300 }
);

const cachedMeta = unstable_cache(loadMeta, ["feed-showcase-meta-v2"], { revalidate: 120 });

const showcaseRowsMem = new Map<string, { at: number; rows: FeedShowcaseRow[] }>();
const SHOWCASE_MEM_MS = 120_000;

/** Vitrina precalculada puede quedar desfasada tras `archive_stale_active_sales`. */
async function filterStillActiveShowcaseRows(rows: FeedShowcaseRow[]): Promise<FeedShowcaseRow[]> {
  if (!rows.length) return rows;
  const ids = rows.map((r) => String(r.listing_id));
  const seenMap = await loadListingSeenMap(ids);
  return rows
    .filter((r) => seenMap.has(String(r.listing_id)))
    .filter(isShowcaseRowAllowed)
    .filter((r) => rowSeenFresh(r, seenMap.get(String(r.listing_id))))
    .filter((r) => passesShowcaseSurfacePolicy(r));
}

async function loadShowcaseRowsRaw(limit: number, afterRank: number): Promise<FeedShowcaseRow[]> {
  const memKey = `raw:${afterRank}:${limit}`;
  const hit = showcaseRowsMem.get(memKey);
  if (hit && Date.now() - hit.at < SHOWCASE_MEM_MS) return hit.rows as FeedShowcaseRow[];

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
  const rows = (data ?? []) as FeedShowcaseRow[];
  if (showcaseRowsMem.size > 48) showcaseRowsMem.clear();
  showcaseRowsMem.set(memKey, { at: Date.now(), rows });
  return rows;
}

async function loadShowcaseRows(limit: number, afterRank: number): Promise<FeedShowcaseRow[]> {
  const raw = await loadShowcaseRowsRaw(limit, afterRank);
  return filterStillActiveShowcaseRows(raw);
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
  async () => filterStillActiveShowcaseRows(await loadShowcaseRowsRaw(120, 0)),
  ["feed-showcase-first-100-v10-surface"],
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
    const navigable = await cachedNavigableVerified();
    const scanned = navigable > 0 ? navigable : meta.verified ?? meta.showcase ?? meta.listable ?? 0;

    let afterRank = 0;
    if (opts.cursor) {
      afterRank = (await rankAfterCursor(opts.cursor)) ?? Number.MAX_SAFE_INTEGER;
    } else if (offset > 0) {
      afterRank = offset;
    }

  const pageRows: FeedShowcaseRow[] = [];
    let cursorRank = afterRank;
    let exhausted = false;
    const BATCH = Math.min(100, Math.max(limit, 40));

    while (pageRows.length < limit && !exhausted) {
      const useCache =
        !opts.cursor && offset === 0 && pageRows.length === 0 && limit <= 100;
      const rawBatch = useCache
        ? await loadShowcaseRowsRaw(120, 0)
        : await loadShowcaseRowsRaw(BATCH, cursorRank);
      if (!rawBatch.length) {
        exhausted = true;
        break;
      }
      const batch = await filterStillActiveShowcaseRows(rawBatch);
      for (const r of batch) {
        pageRows.push(r);
        if (pageRows.length >= limit) break;
      }
      const lastRaw = rawBatch[rawBatch.length - 1]!;
      cursorRank = typeof lastRaw.rank === "number" ? lastRaw.rank : cursorRank;
      if (rawBatch.length < (useCache ? 120 : BATCH)) exhausted = true;
    }

    if (pageRows.length > 0 && !exhausted) {
      const lastRank =
        typeof pageRows[pageRows.length - 1]!.rank === "number"
          ? pageRows[pageRows.length - 1]!.rank
          : cursorRank;
      const tail = await loadShowcaseRowsRaw(1, lastRank);
      if (!tail.length) exhausted = true;
    } else if (pageRows.length > 0 && pageRows.length < limit) {
      exhausted = true;
    }

    if (!pageRows.length) {
      return offset > 0 || opts.cursor
        ? { ...EMPTY, scanned, catalogListableTotal: meta.listable ?? meta.showcase }
        : null;
    }

    const lastRow = pageRows[pageRows.length - 1]!;
    const nextCursorRank = typeof lastRow.rank === "number" ? lastRow.rank : undefined;

    return {
      items: pageRows.map(feedShowcaseRowToCard),
      scanned,
      catalogListableTotal: meta.listable ?? meta.showcase,
      exhausted,
      nextRank: typeof nextCursorRank === "number" ? nextCursorRank : undefined,
      source: "feed_showcase",
    };
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    if (isMissingShowcase(message)) return null;
    throw e;
  }
}