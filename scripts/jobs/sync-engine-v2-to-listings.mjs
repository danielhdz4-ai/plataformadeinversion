/**
 * Publica en `listings` los campos de oportunidad del motor v2 (sin espejo opportunity-score.mjs).
 */
import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
const version = process.env.ENGINE_VERSION ?? "v2-shadow-0.4.2";
const limit = Number(process.env.ENGINE_SYNC_LIMIT ?? "2000");

if (!url || !key) {
  console.error("Faltan credenciales Supabase");
  process.exit(1);
}

const supabase = createClient(url, key);

const { data: rows, error } = await supabase
  .from("listing_analysis")
  .select(
    "listing_id, score_for_ranking, discount_mid_pct, discount_conservative_pct, discount_verified, valuation_mid, needs_review, data_confidence"
  )
  .eq("engine_version", version)
  .order("computed_at", { ascending: false })
  .limit(limit);

if (error) throw error;

let n = 0;
const batchStart = new Date().toISOString();
for (const a of rows ?? []) {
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
    })
    .eq("id", a.listing_id);
  if (!up) n++;
}
console.log("sync-engine-v2-to-listings:", n, "/", rows?.length ?? 0);