/**
 * Origen de listing_investment.rent_est en verificados con pocos comparables.
 * node --env-file=apps/web/.env.local scripts/ops/probe-rent-est-provenance.mjs
 */
import { createClient } from "@supabase/supabase-js";
import { loadJobEnv } from "../jobs/lib/load-env.mjs";

loadJobEnv();
const admin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY,
  { auth: { persistSession: false } }
);

const { data: rows } = await admin
  .from("listing_analysis")
  .select("listing_id, rent_basis, rent_confidence, discount_verified")
  .eq("engine_version", "v2-shadow-0.4.2")
  .eq("discount_verified", true)
  .limit(500);

const ids = (rows ?? []).map((r) => r.listing_id);
const analysisById = new Map((rows ?? []).map((r) => [r.listing_id, r]));

const samples = [];
for (const id of ids.slice(0, 80)) {
  const { data: l } = await admin
    .from("listings")
    .select(
      "id, title, city, price, listing_investment(rent_est, roi_gross, rent_confidence, comparables_count)"
    )
    .eq("id", id)
    .maybeSingle();
  const inv = Array.isArray(l?.listing_investment)
    ? l.listing_investment[0]
    : l?.listing_investment;
  const comps = Number(inv?.comparables_count ?? 0);
  if (comps >= 3) continue;
  const a = analysisById.get(id);
  const { data: near } = await admin.rpc("rent_comparables_near", {
    p_listing_id: id,
    max_m: 1200,
    lim: 5,
    fresh_days: 7,
  });
  samples.push({
    id,
    city: l?.city,
    price: l?.price,
    rent_est: inv?.rent_est,
    roi_gross: inv?.roi_gross,
    comparables_count: comps,
    rent_confidence: inv?.rent_confidence,
    analysis_rent_basis: a?.rent_basis,
    spatial_comps_near: (near ?? []).length,
    implied_roi_pct:
      l?.price && inv?.rent_est
        ? Math.round(((Number(inv.rent_est) * 12 * 100) / Number(l.price)) * 10) / 10
        : null,
  });
  if (samples.length >= 12) break;
}

console.log(
  JSON.stringify(
    {
      note: "rent_est en listing_investment viene del job precompute-roi (rent_comparables_near o fallback heurístico); analysis.rent_basis documenta la fuente v2.",
      low_comp_verified_samples: samples,
      at: new Date().toISOString(),
    },
    null,
    2
  )
);