import {
  passesShowcaseSurfacePolicy,
  type ShowcaseSurfaceOpts,
} from "@/lib/listing/showcase-surface-policy";
import {
  FEED_SHOWCASE_SELECT,
  type FeedShowcaseRow,
} from "@/lib/opportunities/feed-showcase-row";
import { createAdminClient } from "@/lib/supabase/admin";

export async function loadVerifiedShowcaseSurfaceRows(
  opts: ShowcaseSurfaceOpts & { maxRows?: number } = {}
): Promise<FeedShowcaseRow[]> {
  const admin = createAdminClient();
  const limit = opts.maxRows ?? 800;
  const { data, error } = await admin
    .from("feed_showcase")
    .select(FEED_SHOWCASE_SELECT)
    .eq("verified", true)
    .order("rank", { ascending: true })
    .limit(limit);
  if (error || !data?.length) return [];
  return (data as FeedShowcaseRow[]).filter((r) => passesShowcaseSurfacePolicy(r, opts));
}