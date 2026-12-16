/**
 * Publica en `listings` los campos de oportunidad del motor v2 (sin espejo opportunity-score.mjs).
 * Pagina todo `listing_analysis` de la versión activa.
 */
import { createClient } from "@supabase/supabase-js";
import { computeListable } from "./lib/compute-listable.mjs";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
const version = process.env.ENGINE_VERSION ?? "v2-shadow-0.4.2";
const pageSize = Number(process.env.ENGINE_SYNC_LIMIT ?? "100");
const startOffset = Number(process.env.ENGINE_SYNC_OFFSET ?? "0");
const maxPages = Number(process.env.ENGINE_SYNC_MAX_PAGES ?? "0");

if (!url || !key) {
  console.error("Faltan credenciales Supabase");
  process.exit(1);
}

const supabase = createClient(url, key);

let offset = startOffset;
let grandTotal = 0;
let grandOk = 0;
let pagesDone = 0;
const batchStart = new Date().toISOString();

function emitCheckpoint(payload) {
  console.log("SYNC_CHECKPOINT", JSON.stringify(payload));
}

try {
for (;;) {
  const { data: rows, error } = await supabase
    .from("listing_analysis")
    .select(
      "listing_id, score_for_ranking, discount_mid_pct, discount_conservative_pct, discount_verified, valuation_mid, needs_review, data_confidence"
    )
    .eq("engine_version", version)
    .order("listing_id", { ascending: true })
    .range(offset, offset + pageSize - 1);

  if (error) throw error;
  if (!rows?.length) break;

  let n = 0;
  for (const a of rows) {
    const score = a.score_for_ranking ?? null;
    const disc = a.discount_conservative_pct ?? null;
    const verified =
      Boolean(a.discount_verified) &&
      (a.data_confidence === "A" || a.data_confidence === "B") &&
      disc != null &&
      disc > 0 &&
      disc <= 60;
    const isOpp =
      verified &&
      !a.needs_review &&
      score != null &&
      score >= 45 &&
      disc >= 10;
    const { data: listingRow } = await supabase
      .from("listings")
      .select(
        "price, sqm, title, property_kind, thumbnail_url, source_portal, listing_investment(rent_est, roi_gross, rent_confidence, comparables_count)"
      )
      .eq("id", a.listing_id)
      .maybeSingle();
    const inv = Array.isArray(listingRow?.listing_investment)
      ? listingRow.listing_investment[0]
      : listingRow?.listing_investment;
    const listable = computeListable({
      price: Number(listingRow?.price ?? 0),
      sqm: listingRow?.sqm != null ? Number(listingRow.sqm) : null,
      propertyKind: listingRow?.property_kind ?? null,
      rentEst: inv?.rent_est != null ? Number(inv.rent_est) : null,
      roiGross: inv?.roi_gross != null ? Number(inv.roi_gross) : null,
      rentConfidence: inv?.rent_confidence ?? null,
      comparablesCount: inv?.comparables_count ?? null,
      opportunityScore: score,
      opportunityValuationMid: a.valuation_mid,
      opportunityDiscountPct: disc,
      thumbnailUrl: listingRow?.thumbnail_url ?? null,
      sourcePortal: listingRow?.source_portal ?? null,
      opportunityDiscountVerified: verified,
      opportunityEngineVersion: version,
      opportunityDataConfidence: a.data_confidence ?? null,
      opportunityNeedsReview: Boolean(a.needs_review),
    });

    const { error: up } = await supabase
      .from("listings")
      .update({
        is_opportunity: isOpp,
        opportunity_score: score,
        opportunity_discount_pct: disc,
        opportunity_valuation_mid: a.valuation_mid,
        opportunity_computed_at: batchStart,
        opportunity_engine_version: version,
        opportunity_discount_verified: verified,
        opportunity_needs_review: Boolean(a.needs_review),
        opportunity_data_confidence: a.data_confidence ?? null,
        is_listable: listable.isListable,
        listable_reason: listable.reason,
      })
      .eq("id", a.listing_id);
    if (!up) n++;
  }
  grandTotal += rows.length;
  grandOk += n;
  console.log(`sync-engine-v2-to-listings page offset ${offset}:`, n, "/", rows.length);
  pagesDone += 1;
  offset += pageSize;
  if (rows.length < pageSize) break;
  if (maxPages > 0 && pagesDone >= maxPages) {
    emitCheckpoint({
      status: "partial",
      nextOffset: offset,
      grandOk,
      grandTotal,
      pagesDone,
    });
    process.exit(0);
  }
}

console.log("sync-engine-v2-to-listings TOTAL:", grandOk, "/", grandTotal);
try {
  const { data: refreshed, error: refreshErr } = await supabase.rpc("refresh_feed_showcase");
  if (refreshErr) console.warn("refresh_feed_showcase:", refreshErr.message);
  else console.log("refresh_feed_showcase:", refreshed);
} catch (e) {
  console.warn("refresh_feed_showcase skipped:", e instanceof Error ? e.message : e);
}
emitCheckpoint({ status: "done", nextOffset: offset, grandOk, grandTotal });
} catch (e) {
  const message = e instanceof Error ? e.message : String(e);
  console.error("sync-engine-v2-to-listings error:", message);
  emitCheckpoint({
    status: "error",
    nextOffset: offset,
    grandOk,
    grandTotal,
    message,
  });
  process.exit(1);
}