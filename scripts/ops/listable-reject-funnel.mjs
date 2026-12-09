/**
 * Recuento por condición que descarta verificados del escaparate (Prompt 22 §1.2).
 * node --env-file=apps/web/.env.local scripts/ops/listable-reject-funnel.mjs
 */
import { createClient } from "@supabase/supabase-js";
import { loadJobEnv } from "../jobs/lib/load-env.mjs";
import { computeListable } from "../jobs/lib/compute-listable.mjs";

loadJobEnv();
const admin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY,
  { auth: { persistSession: false } }
);

const VERSION = "v2-shadow-0.4.2";
const buckets = new Map();
const bump = (k) => buckets.set(k, (buckets.get(k) ?? 0) + 1);

let total = 0;
let wouldListable = 0;
let dbListable = 0;
const PAGE = 400;
let from = 0;

for (;;) {
  const { data, error } = await admin
    .from("listing_analysis")
    .select("listing_id, discount_verified, data_confidence, needs_review")
    .eq("engine_version", VERSION)
    .eq("discount_verified", true)
    .eq("needs_review", false)
    .in("data_confidence", ["A", "B"])
    .range(from, from + PAGE - 1);
  if (error) throw error;
  if (!data?.length) break;

  const ids = data.map((r) => r.listing_id);
  const { data: listings } = await admin
    .from("listings")
    .select(
      "id, price, sqm, title, property_kind, thumbnail_url, source_portal, opportunity_score, opportunity_discount_pct, opportunity_valuation_mid, opportunity_engine_version, opportunity_discount_verified, opportunity_data_confidence, opportunity_needs_review, is_listable, listing_investment(rent_est, roi_gross, rent_confidence, comparables_count)"
    )
    .in("id", ids)
    .eq("status", "active")
    .eq("operation", "sale");

  for (const row of listings ?? []) {
    total++;
    if (row.is_listable) dbListable++;
    const inv = Array.isArray(row.listing_investment)
      ? row.listing_investment[0]
      : row.listing_investment;
    const next = computeListable({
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
      opportunityDiscountVerified: true,
      opportunityEngineVersion: VERSION,
      opportunityDataConfidence: row.opportunity_data_confidence,
      opportunityNeedsReview: row.opportunity_needs_review,
    });
    if (next.isListable) wouldListable++;
    else for (const f of next.fails) bump(f);
    if (!row.opportunity_discount_verified) bump("listings_column_not_synced");
  }

  from += PAGE;
  if (data.length < PAGE) break;
}

console.log(
  JSON.stringify(
    {
      verifiedAnalysisAb: total,
      dbListableAmongThose: dbListable,
      computeListablePass: wouldListable,
      rejectBuckets: Object.fromEntries([...buckets.entries()].sort((a, b) => b[1] - a[1])),
      at: new Date().toISOString(),
    },
    null,
    2
  )
);