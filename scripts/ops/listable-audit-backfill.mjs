/**
 * Auditoría y backfill completo de is_listable (ventas activas).
 * node --env-file=apps/web/.env.local scripts/ops/listable-audit-backfill.mjs --audit
 * node --env-file=apps/web/.env.local scripts/ops/listable-audit-backfill.mjs --apply
 */
import { createClient } from "@supabase/supabase-js";
import { computeListable, isVerifiedShowcaseTier } from "../jobs/lib/compute-listable.mjs";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error("Faltan NEXT_PUBLIC_SUPABASE_URL y SUPABASE_SERVICE_ROLE_KEY");
  process.exit(1);
}

const mode = process.argv.includes("--apply") ? "apply" : "audit";
const supabase = createClient(url, key);
const pageSize = Number(process.env.LISTABLE_BACKFILL_PAGE ?? 150);
const backfillStart = Number(process.env.LISTABLE_BACKFILL_OFFSET ?? "0");
const maxScanThisRun = Number(process.env.LISTABLE_BACKFILL_MAX_SCAN ?? "0");

const SELECT =
  "id, price, sqm, title, property_kind, thumbnail_url, source_portal, opportunity_score, opportunity_discount_pct, opportunity_valuation_mid, opportunity_engine_version, opportunity_discount_verified, opportunity_data_confidence, opportunity_needs_review, is_listable, listing_investment(rent_est, roi_gross, rent_confidence, comparables_count)";

const { count: listableBeforeCount } = await supabase
  .from("listings")
  .select("id", { count: "exact", head: true })
  .eq("status", "active")
  .eq("operation", "sale")
  .eq("is_listable", true);

const stats = {
  mode,
  scanned: 0,
  listableTrue: 0,
  listableFalse: 0,
  verifiedShowcaseTier: 0,
  failCounts: {},
  updated: 0,
  unchanged: 0,
  listableTrueBeforeDb: listableBeforeCount ?? null,
  listableTrueAfterDb: null,
};

function bumpFail(fails) {
  for (const f of fails) {
    stats.failCounts[f] = (stats.failCounts[f] ?? 0) + 1;
  }
}

function emitListableCheckpoint(payload) {
  console.log("LISTABLE_CHECKPOINT", JSON.stringify(payload));
}

try {
for (let from = backfillStart; ; from += pageSize) {
  const { data: rows, error } = await supabase
    .from("listings")
    .select(SELECT)
    .eq("status", "active")
    .eq("operation", "sale")
    .order("id")
    .range(from, from + pageSize - 1);

  if (error) throw error;
  if (!rows?.length) break;

  const updates = [];

  for (const row of rows) {
    stats.scanned++;
    const inv = Array.isArray(row.listing_investment)
      ? row.listing_investment[0]
      : row.listing_investment;

    const listable = computeListable({
      price: Number(row.price),
      sqm: row.sqm,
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
      opportunityDiscountVerified: row.opportunity_discount_verified,
      opportunityEngineVersion: row.opportunity_engine_version,
      opportunityDataConfidence: row.opportunity_data_confidence,
      opportunityNeedsReview: row.opportunity_needs_review,
    });

    if (listable.isListable) stats.listableTrue++;
    else {
      stats.listableFalse++;
      bumpFail(listable.fails);
    }
    if (listable.isListable && isVerifiedShowcaseTier(row)) stats.verifiedShowcaseTier++;

    if (mode === "apply") {
      const nextReason = listable.reason;
      const nextListable = listable.isListable;
      if (row.is_listable === nextListable && row.listable_reason === nextReason) {
        stats.unchanged++;
      } else {
        updates.push({
          id: row.id,
          is_listable: nextListable,
          listable_reason: nextReason,
        });
      }
    }
  }

  if (mode === "apply" && updates.length) {
    for (const chunk of chunks(updates, 40)) {
      const results = await Promise.all(
        chunk.map((u) =>
          supabase
            .from("listings")
            .update({ is_listable: u.is_listable, listable_reason: u.listable_reason })
            .eq("id", u.id)
        )
      );
      stats.updated += results.filter((r) => !r.error).length;
    }
  }

  if (from % 4000 === 0 && from > 0) {
    console.error(`… ${stats.scanned} filas`);
  }
  if (maxScanThisRun > 0 && stats.scanned >= maxScanThisRun) {
    emitListableCheckpoint({ status: "partial", nextOffset: from + pageSize, ...stats });
    console.log(JSON.stringify(stats, null, 2));
    process.exit(0);
  }
  if (rows.length < pageSize) break;
}

if (mode === "apply") {
  const { count } = await supabase
    .from("listings")
    .select("id", { count: "exact", head: true })
    .eq("status", "active")
    .eq("operation", "sale")
    .eq("is_listable", true);
  stats.listableTrueAfterDb = count ?? 0;
}

stats.failCountsSorted = Object.entries(stats.failCounts).sort((a, b) => b[1] - a[1]);
emitListableCheckpoint({ status: "done", nextOffset: null, ...stats });
console.log(JSON.stringify(stats, null, 2));
} catch (e) {
  const message = e instanceof Error ? e.message : String(e);
  console.error("listable-audit-backfill error:", message);
  emitListableCheckpoint({ status: "error", message, ...stats });
  process.exit(1);
}

function chunks(arr, n) {
  const out = [];
  for (let i = 0; i < arr.length; i += n) out.push(arr.slice(i, i + n));
  return out;
}