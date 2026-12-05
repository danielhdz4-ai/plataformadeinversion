import { DEFAULT_ASKING_TO_CLOSE_FACTOR, SIZE_ELASTICITY_BETA } from "../../../packages/engine/dist/index.js";

function mapMethod(m) {
  if (m === "sale_comps") return "comps";
  if (m === "notary" || m === "cp_m2") return "cp_stat";
  return "none";
}

export async function persistListingValuations(supabase, analyses) {
  const rows = analyses.map((a) => {
    const mid = a.valuation_mid;
    const low = a.valuation_low;
    const high = a.valuation_high;
    return {
      listing_id: a.listing_id,
      engine_version: a.engine_version,
      method: mapMethod(a.valuation_method),
      n_comps: a.valuation_n_comps ?? 0,
      radius_m: null,
      dispersion: a.valuation_dispersion,
      val_p10: low,
      val_p25: low,
      val_mid: mid,
      val_p75: high,
      val_p90: high,
      confidence: a.valuation_confidence ?? "C",
      asking_to_close_factor: DEFAULT_ASKING_TO_CLOSE_FACTOR,
      size_beta: SIZE_ELASTICITY_BETA,
      discount_conservative_pct: a.discount_conservative_pct,
      discount_verified: Boolean(a.discount_verified),
      flags: Array.isArray(a.flags) ? a.flags : [],
      null_reason: mid == null ? (a.valuation_method === "insufficient" ? "insufficient" : "gated") : null,
      inputs_hash: a.inputs_hash,
      computed_at: a.computed_at ?? new Date().toISOString(),
    };
  });

  let ok = 0;
  for (const row of rows) {
    const { error } = await supabase.from("listing_valuation").upsert(row, { onConflict: "listing_id" });
    if (!error) ok++;
    else console.warn("listing_valuation", row.listing_id, error.message);
  }
  return ok;
}