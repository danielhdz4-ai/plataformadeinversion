/**
 * Recuento G2 verificado vs is_listable (diagnóstico feed).
 * node --env-file=apps/web/.env.local scripts/ops/count-verified-listable.mjs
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

const { count: verifiedTotal } = await admin
  .from("listings")
  .select("id", { count: "exact", head: true })
  .eq("status", "active")
  .eq("operation", "sale")
  .eq("opportunity_discount_verified", true)
  .eq("opportunity_engine_version", "v2-shadow-0.4.2");

const { count: listableVerified } = await admin
  .from("listings")
  .select("id", { count: "exact", head: true })
  .eq("status", "active")
  .eq("operation", "sale")
  .eq("is_listable", true)
  .eq("opportunity_discount_verified", true);

const failBuckets = new Map();
let sample = 0;
const PAGE = 500;
let from = 0;
while (sample < 4000) {
  const { data, error } = await admin
    .from("listings")
    .select(
      "id, price, sqm, property_kind, thumbnail_url, source_portal, opportunity_score, opportunity_discount_pct, opportunity_valuation_mid, opportunity_engine_version, opportunity_discount_verified, opportunity_data_confidence, opportunity_needs_review, is_listable, listable_reason, listing_investment(rent_est, roi_gross, rent_confidence, comparables_count)"
    )
    .eq("status", "active")
    .eq("operation", "sale")
    .eq("opportunity_discount_verified", true)
    .eq("opportunity_engine_version", "v2-shadow-0.4.2")
    .range(from, from + PAGE - 1);
  if (error) throw error;
  if (!data?.length) break;
  for (const row of data) {
    sample++;
    const inv = Array.isArray(row.listing_investment)
      ? row.listing_investment[0]
      : row.listing_investment;
    const next = computeListable({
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
    if (!next.isListable) {
      for (const f of next.fails) failBuckets.set(f, (failBuckets.get(f) ?? 0) + 1);
    }
  }
  from += PAGE;
  if (data.length < PAGE) break;
}

console.log(
  JSON.stringify(
    {
      verifiedTotal,
      listableVerifiedDb: listableVerified,
      failBucketsVerifiedSample: Object.fromEntries(failBuckets),
      verifiedSampled: sample,
      at: new Date().toISOString(),
    },
    null,
    2
  )
);