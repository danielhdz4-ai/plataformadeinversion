/**
 * Marca is_listable en listings activos con inversión + oportunidad publicada.
 * node --env-file=.env.local scripts/jobs/backfill-listable.mjs
 */
import { createClient } from "@supabase/supabase-js";
import { computeListable } from "./lib/compute-listable.mjs";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error("Faltan credenciales Supabase");
  process.exit(1);
}

const supabase = createClient(url, key);
const pageSize = 500;
let offset = 0;
let updated = 0;

for (;;) {
  const { data: rows, error } = await supabase
    .from("listings")
    .select(
      "id, price, sqm, title, property_kind, opportunity_score, opportunity_discount_pct, opportunity_valuation_mid, listing_investment(rent_est, roi_gross)"
    )
    .eq("status", "active")
    .eq("operation", "sale")
    .is("listable_reason", null)
    .order("id")
    .range(offset, offset + pageSize - 1);

  if (error) throw error;
  if (!rows?.length) break;

  for (const row of rows) {
    const inv = Array.isArray(row.listing_investment)
      ? row.listing_investment[0]
      : row.listing_investment;
    const listable = computeListable({
      price: Number(row.price),
      sqm: row.sqm,
      rentEst: inv?.rent_est,
      roiGross: inv?.roi_gross,
      opportunityScore: row.opportunity_score,
      opportunityValuationMid: row.opportunity_valuation_mid,
      opportunityDiscountPct: row.opportunity_discount_pct,
    });
    const { error: up } = await supabase
      .from("listings")
      .update({
        is_listable: listable.isListable,
        listable_reason: listable.reason,
      })
      .eq("id", row.id);
    if (!up) updated++;
  }

  console.log("backfill-listable page", offset, "ok", updated);
  if (rows.length < pageSize) break;
  offset += pageSize;
}

console.log("backfill-listable TOTAL updated:", updated);