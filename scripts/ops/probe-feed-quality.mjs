/**
 * Muestra calidad del feed listable en BD (service role).
 * node --env-file=apps/web/.env.local scripts/ops/probe-feed-quality.mjs
 */
import { createClient } from "@supabase/supabase-js";
import { computeListable, isVerifiedShowcaseTier } from "../jobs/lib/compute-listable.mjs";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
const sb = createClient(url, key);

const { count: listableDb } = await sb
  .from("listings")
  .select("id", { count: "exact", head: true })
  .eq("status", "active")
  .eq("operation", "sale")
  .eq("is_listable", true);

const { data: sample } = await sb
  .from("listings")
  .select(
    "id, price, sqm, title, property_kind, thumbnail_url, source_portal, opportunity_score, opportunity_discount_pct, opportunity_valuation_mid, opportunity_engine_version, opportunity_discount_verified, opportunity_data_confidence, opportunity_needs_review, listing_investment(rent_est, roi_gross, rent_confidence, comparables_count)"
  )
  .eq("status", "active")
  .eq("operation", "sale")
  .eq("is_listable", true)
  .order("opportunity_score", { ascending: false })
  .limit(250);

let roi78 = 0;
let rentCap = 0;
let verified = 0;
for (const r of sample ?? []) {
  const inv = Array.isArray(r.listing_investment) ? r.listing_investment[0] : r.listing_investment;
  if (inv?.roi_gross != null && Math.abs(Number(inv.roi_gross) - 7.8) <= 0.15) roi78++;
  const cap = Math.round(Number(r.price) * 0.0065);
  if (inv?.rent_est != null && Math.abs(Math.round(inv.rent_est) - cap) <= 2) rentCap++;
  if (isVerifiedShowcaseTier(r)) verified++;
}

const audit = { listableDb, sampleN: sample?.length ?? 0, roi78InTop250: roi78, rentCapInTop250: rentCap, verifiedInTop250: verified };

const { count: verifiedShowcaseListable } = await sb
  .from("listings")
  .select("id", { count: "exact", head: true })
  .eq("status", "active")
  .eq("operation", "sale")
  .eq("is_listable", true)
  .eq("opportunity_engine_version", "v2-shadow-0.4.2")
  .eq("opportunity_discount_verified", true)
  .in("opportunity_data_confidence", ["A", "B"])
  .eq("opportunity_needs_review", false);

console.log(JSON.stringify({ ...audit, verifiedShowcaseListable }, null, 2));