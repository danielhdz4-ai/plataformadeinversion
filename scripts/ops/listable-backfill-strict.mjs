/**
 * Backfill is_listable estricto (cursor por id).
 * node --env-file=apps/web/.env.local scripts/ops/listable-backfill-strict.mjs
 */
import { createClient } from "@supabase/supabase-js";
import { computeListable } from "../jobs/lib/compute-listable.mjs";

const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);
const BATCH = 100;
const SELECT =
  "id, price, sqm, title, property_kind, thumbnail_url, source_portal, is_listable, opportunity_score, opportunity_discount_pct, opportunity_valuation_mid, listing_investment(rent_est, roi_gross, rent_confidence, comparables_count)";

const { count: before } = await sb
  .from("listings")
  .select("id", { count: "exact", head: true })
  .eq("status", "active")
  .eq("operation", "sale")
  .eq("is_listable", true);

const stats = { before, demoted: 0, promoted: 0, scannedTrue: 0, scannedFalse: 0 };

function evalRow(row) {
  const inv = Array.isArray(row.listing_investment) ? row.listing_investment[0] : row.listing_investment;
  return computeListable({
    price: Number(row.price),
    sqm: row.sqm,
    title: row.title,
    propertyKind: row.property_kind,
    rentEst: inv?.rent_est,
    roiGross: inv?.roi_gross,
    rentConfidence: inv?.rent_confidence,
    comparablesCount: inv?.comparables_count,
    opportunityScore: row.opportunity_score,
    opportunityValuationMid: row.opportunity_valuation_mid,
    opportunityDiscountPct: row.opportunity_discount_pct,
    thumbnailUrl: row.thumbnail_url,
    sourcePortal: row.source_portal,
  });
}

async function scanPass(filterListable, statScan, statFlip) {
  let afterId = "";
  for (;;) {
    let q = sb
      .from("listings")
      .select(SELECT)
      .eq("status", "active")
      .eq("operation", "sale")
      .eq("is_listable", filterListable)
      .order("id", { ascending: true })
      .limit(BATCH);
    if (afterId) q = q.gt("id", afterId);
    if (!filterListable) q = q.gt("opportunity_score", 0).not("thumbnail_url", "is", null);
    const { data, error } = await q;
    if (error) throw error;
    if (!data?.length) break;
    afterId = data[data.length - 1].id;

    const updates = [];
    for (const row of data) {
      stats[statScan]++;
      const next = evalRow(row);
      if (next.isListable !== filterListable) {
        updates.push({
          id: row.id,
          is_listable: next.isListable,
          listable_reason: next.reason,
        });
      }
    }
    for (const u of updates) {
      const { error: ue } = await sb
        .from("listings")
        .update({ is_listable: u.is_listable, listable_reason: u.listable_reason })
        .eq("id", u.id);
      if (ue) throw ue;
      stats[statFlip]++;
    }
    if (stats[statScan] % 2000 < BATCH) {
      console.error("progress", stats);
    }
    if (data.length < BATCH) break;
  }
}

console.error("Demote pass…");
await scanPass(true, "scannedTrue", "demoted");
console.error("Promote pass…");
await scanPass(false, "scannedFalse", "promoted");

const { count: after } = await sb
  .from("listings")
  .select("id", { count: "exact", head: true })
  .eq("status", "active")
  .eq("operation", "sale")
  .eq("is_listable", true);

stats.after = after;
console.log(JSON.stringify(stats, null, 2));