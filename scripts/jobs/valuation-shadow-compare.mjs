#!/usr/bin/env node
/**
 * Compara opportunity_valuation_mid (legacy) vs listing_valuation (v2 sombra).
 * Escribe filas en valuation_audit.
 */
import { createClient } from "@supabase/supabase-js";
import { randomUUID } from "node:crypto";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error("Faltan credenciales Supabase");
  process.exit(1);
}

const supabase = createClient(url, key);
const limit = Number(process.env.VALUATION_COMPARE_LIMIT ?? "500");
const runId = process.env.VALUATION_AUDIT_RUN_ID ?? randomUUID();

const { data: vals, error } = await supabase
  .from("listing_valuation")
  .select("listing_id, val_mid, method, discount_verified")
  .not("val_mid", "is", null)
  .order("computed_at", { ascending: false })
  .limit(limit);

if (error) throw error;
const ids = (vals ?? []).map((v) => v.listing_id);
if (!ids.length) {
  console.log("Sin filas listing_valuation");
  process.exit(0);
}

const { data: listings, error: lErr } = await supabase
  .from("listings")
  .select("id, price, sqm, opportunity_valuation_mid, opportunity_discount_pct")
  .in("id", ids);
if (lErr) throw lErr;

const legacyById = new Map((listings ?? []).map((l) => [l.id, l]));
const audits = [];

for (const v of vals ?? []) {
  const leg = legacyById.get(v.listing_id);
  if (!leg) continue;
  const price = Number(leg.price);
  const sqm = leg.sqm != null ? Number(leg.sqm) : null;
  const legacyVal = leg.opportunity_valuation_mid != null ? Number(leg.opportunity_valuation_mid) : null;
  const v2 = v.val_mid != null ? Number(v.val_mid) : null;
  if (!price || !legacyVal || !v2) continue;
  const ratio = legacyVal / v2;
  const flag =
    ratio > 1.45 && ratio <= 1.6
      ? "legacy_clamp_band"
      : ratio > 1.6
        ? "legacy_above_v2"
        : Math.abs(legacyVal - v2) / v2 < 0.05
          ? null
          : "divergent";
  audits.push({
    run_id: runId,
    listing_id: v.listing_id,
    kind: "legacy_vs_v2",
    ppm_ask: sqm ? price / sqm : null,
    ppm_val: sqm ? v2 / sqm : null,
    ratio,
    flag,
  });
}

if (audits.length) {
  const { error: insErr } = await supabase.from("valuation_audit").insert(audits);
  if (insErr) throw insErr;
}

const summary = {
  runId,
  compared: audits.length,
  clampBand: audits.filter((a) => a.flag === "legacy_clamp_band").length,
  divergent: audits.filter((a) => a.flag === "divergent").length,
};
console.log(JSON.stringify(summary, null, 2));