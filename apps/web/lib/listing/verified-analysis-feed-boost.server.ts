import { ACTIVE_ENGINE_VERSION } from "@/lib/engine-v2/constants";
import { loadAnalysisByListingIds } from "@/lib/engine-v2/load-analysis-map";
import { LISTABLE_FEED_SELECT, type ListableFeedRow } from "@/lib/listing/listable-feed.server";
import { createAdminClient } from "@/lib/supabase/admin";

/** Cabecera del escaparate: análisis G2 verificado (fuente catálogo) aunque `listings` lleve sync antiguo. */
export async function loadVerifiedAnalysisFeedBoost(
  limit: number,
  listableReady: boolean
): Promise<ListableFeedRow[]> {
  const admin = createAdminClient();
  const { data: analysisRows, error: aErr } = await admin
    .from("listing_analysis")
    .select("listing_id, score_for_ranking")
    .eq("engine_version", ACTIVE_ENGINE_VERSION)
    .eq("discount_verified", true)
    .eq("needs_review", false)
    .in("data_confidence", ["A", "B"])
    .order("score_for_ranking", { ascending: false, nullsFirst: false })
    .limit(Math.min(200, limit * 3));
  if (aErr || !analysisRows?.length) return [];

  const ids = analysisRows.map((r) => r.listing_id as string);
  const { data: listings, error: lErr } = listableReady
    ? await admin
        .from("listings")
        .select(LISTABLE_FEED_SELECT)
        .eq("status", "active")
        .eq("operation", "sale")
        .eq("is_listable", true)
        .in("id", ids)
        .not("thumbnail_url", "is", null)
        .neq("thumbnail_url", "")
    : await admin
        .from("listings")
        .select(LISTABLE_FEED_SELECT)
        .eq("status", "active")
        .eq("operation", "sale")
        .in("id", ids)
        .not("thumbnail_url", "is", null)
        .neq("thumbnail_url", "");
  if (lErr || !listings?.length) return [];

  const order = new Map(ids.map((id, i) => [id, i]));
  const analysisById = await loadAnalysisByListingIds(ids);
  const rows = (listings as ListableFeedRow[]).sort(
    (a, b) => (order.get(String(a.id)) ?? 999) - (order.get(String(b.id)) ?? 999)
  );

  return rows.slice(0, limit).map((row) => {
    const a = analysisById.get(String(row.id));
    if (!a) return row;
    return {
      ...row,
      opportunity_score:
        a.score_for_ranking ?? a.score_adjusted ?? a.score ?? row.opportunity_score,
      opportunity_discount_pct: a.discount_conservative_pct ?? a.discount_mid_pct ?? row.opportunity_discount_pct,
      opportunity_valuation_mid: a.valuation_mid ?? row.opportunity_valuation_mid,
      opportunity_discount_verified: true,
      opportunity_engine_version: ACTIVE_ENGINE_VERSION,
      opportunity_needs_review: Boolean(a.needs_review),
      opportunity_data_confidence: a.data_confidence ?? row.opportunity_data_confidence,
    };
  });
}