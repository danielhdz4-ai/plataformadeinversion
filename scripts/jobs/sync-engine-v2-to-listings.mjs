/**
 * Publica en `listings` los campos de oportunidad del motor v2 (sin espejo opportunity-score.mjs).
 * Pagina todo `listing_analysis` de la versión activa.
 */
import { createClient } from "@supabase/supabase-js";
import { computeListable } from "./lib/compute-listable.mjs";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
const version = process.env.ENGINE_VERSION ?? "v2-shadow-0.4.2";
const pageSize = Number(process.env.ENGINE_SYNC_LIMIT ?? "500");

if (!url || !key) {
  console.error("Faltan credenciales Supabase");
  process.exit(1);
}

const supabase = createClient(url, key);

let offset = 0;
let grandTotal = 0;
let grandOk = 0;
const batchStart = new Date().toISOString();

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
      disc <= 30;
    const isOpp =
      verified &&
      !a.needs_review &&
      score != null &&
      score >= 45 &&
      disc >= 10;
    const { data: listingRow } = await supabase
      .from("listings")
      .select(
        "price, sqm, title, property_kind, listing_investment(rent_est, roi_gross)"
      )
      .eq("id", a.listing_id)
      .maybeSingle();
    const inv = Array.isArray(listingRow?.listing_investment)
      ? listingRow.listing_investment[0]
      : listingRow?.listing_investment;
    const listable = computeListable({
      price: Number(listingRow?.price ?? 0),
      sqm: listingRow?.sqm != null ? Number(listingRow.sqm) : null,
      rentEst: inv?.rent_est != null ? Number(inv.rent_est) : null,
      roiGross: inv?.roi_gross != null ? Number(inv.roi_gross) : null,
      opportunityScore: score,
      opportunityValuationMid: a.valuation_mid,
      opportunityDiscountPct: disc,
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
  if (rows.length < pageSize) break;
  offset += pageSize;
}

console.log("sync-engine-v2-to-listings TOTAL:", grandOk, "/", grandTotal);