import { ACTIVE_ENGINE_VERSION } from "@/lib/engine-v2/constants";
import {
  OPPORTUNITY_FEED_DEFAULTS,
  listingWithinFreshWindow,
} from "@/lib/listing/opportunity-qualify";
import { isResidentialPropertyKind } from "@/lib/listing/residential-kind";
import { resolveListingSqm } from "@/lib/listing/resolve-sqm";
import { isListingRankable } from "@/lib/listing/listing-rankable";
import { withListableFilter } from "@/lib/listing/listable-column-ready";
import type { FeedCursor } from "@/lib/opportunities/feed-cursor";
import { rowAfterFeedCursor } from "@/lib/opportunities/feed-cursor";
import type { SupabaseClient } from "@supabase/supabase-js";

const FEED_PRICE_MIN = 25_000;
const FEED_PRICE_MAX = 600_000;
const FEED_SQM_MIN = 30;

export const LISTABLE_FEED_SELECT = `
  id, title, price, sqm, city, postal_code, ccaa, geocode_quality, source_portal, source_url,
  thumbnail_url, bedrooms, bathrooms, scraped_at, property_kind,
  is_opportunity, opportunity_score, opportunity_discount_pct, opportunity_valuation_mid,
  opportunity_computed_at, opportunity_engine_version, opportunity_discount_verified,
  opportunity_needs_review, opportunity_data_confidence,
  price_drop_pct, price_previous,
  listing_investment ( rent_est, roi_gross, rent_confidence, comparables_count )
`;

export type ListableFeedRow = Record<string, unknown>;

function freshSinceIso() {
  return new Date(Date.now() - OPPORTUNITY_FEED_DEFAULTS.maxScrapedAgeDays * 86400000).toISOString();
}

function filterResidentialRankable(rows: ListableFeedRow[]) {
  return rows.filter((r) => {
    if (!isResidentialPropertyKind(r.property_kind as string | null)) return false;
    if (!listingWithinFreshWindow(r.scraped_at as string | null)) return false;
    const price = Number(r.price);
    if (!Number.isFinite(price)) return false;
    return isListingRankable({
      price,
      sqm: resolveListingSqm(r.sqm as number | null, r.title as string | null),
      geocode_quality: r.geocode_quality as number | null,
      city: r.city as string | null,
    });
  });
}

function applyCursorFilter<Q extends { or: (expr: string) => Q }>(q: Q, cursor: FeedCursor): Q {
  const score = cursor.score;
  const id = cursor.id;
  return q.or(
    `opportunity_score.lt.${score},and(opportunity_score.eq.${score},id.lt.${id})`
  );
}

/**
 * Escaparate verificado + listable con paginación por cursor (score desc, id desc).
 */
export async function loadListableShowcasePage(
  supabase: SupabaseClient,
  opts: {
    cp?: string;
    limit: number;
    cursor: FeedCursor | null;
    listableReady: boolean;
  }
): Promise<{ rows: ListableFeedRow[]; exhausted: boolean }> {
  const { cp, limit, cursor, listableReady } = opts;
  const batch = Math.min(400, limit * 4 + (cursor ? 80 : 0));

  let q = supabase
    .from("listings")
    .select(LISTABLE_FEED_SELECT)
    .eq("status", "active")
    .eq("operation", "sale");
  q = withListableFilter(q, listableReady);
  q = q
    .eq("opportunity_engine_version", ACTIVE_ENGINE_VERSION)
    .eq("opportunity_discount_verified", true)
    .in("opportunity_data_confidence", ["A", "B"])
    .eq("opportunity_needs_review", false)
    .gte("scraped_at", freshSinceIso())
    .gte("price", FEED_PRICE_MIN)
    .lte("price", FEED_PRICE_MAX)
    .gte("sqm", FEED_SQM_MIN)
    .not("thumbnail_url", "is", null)
    .neq("source_portal", "demo")
    .not("source_portal", "is", null)
    .order("opportunity_score", { ascending: false, nullsFirst: false })
    .order("id", { ascending: false })
    .limit(batch);

  if (cp?.length === 5) q = q.eq("postal_code", cp);
  if (cursor) q = applyCursorFilter(q, cursor);

  const { data, error } = await q;
  if (error) throw error;

  let rows = filterResidentialRankable((data ?? []) as ListableFeedRow[]);
  if (cursor) {
    rows = rows.filter((r) =>
      rowAfterFeedCursor(
        { score: Number(r.opportunity_score ?? -1), id: String(r.id) },
        cursor
      )
    );
  }

  return { rows, exhausted: (data ?? []).length < batch };
}

/** Rellena hasta `limit` filas respetando el cursor SQL inicial. */
export async function loadListableShowcaseFeed(
  supabase: SupabaseClient,
  opts: {
    cp?: string;
    limit: number;
    cursor: FeedCursor | null;
    listableReady: boolean;
  }
): Promise<{ rows: ListableFeedRow[]; exhausted: boolean }> {
  const out: ListableFeedRow[] = [];
  let cursor = opts.cursor;
  let exhausted = false;
  const seen = new Set<string>();

  while (out.length < opts.limit && !exhausted) {
    const page = await loadListableShowcasePage(supabase, {
      cp: opts.cp,
      limit: opts.limit - out.length,
      cursor,
      listableReady: opts.listableReady,
    });
    exhausted = page.exhausted;
    for (const row of page.rows) {
      const id = String(row.id);
      if (seen.has(id)) continue;
      seen.add(id);
      out.push(row);
      if (out.length >= opts.limit) break;
    }
    const last = page.rows.at(-1);
    if (!last || page.rows.length === 0) break;
    cursor = {
      score: Number(last.opportunity_score ?? -1),
      id: String(last.id),
    };
    if (page.rows.length < 8) exhausted = true;
  }

  return { rows: out.slice(0, opts.limit), exhausted };
}