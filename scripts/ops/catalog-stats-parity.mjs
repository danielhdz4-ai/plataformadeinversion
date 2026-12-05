#!/usr/bin/env node
/**
 * Paridad G1: /api/public/catalog-stats vs RPC catalog_stats (service role).
 */
import { createClient } from "@supabase/supabase-js";

const BASE = (process.env.QA_BASE_URL ?? "https://radarinversion.com").replace(/\/$/, "");

function mapRpc(raw) {
  const n = (v) => (typeof v === "number" && Number.isFinite(v) ? v : 0);
  const row = raw ?? {};
  return {
    saleActiveTotal: n(row.sale_active_total),
    withAnalysis: n(row.with_analysis),
    verifiedDiscount: n(row.verified_discount),
    new7d: n(row.new_7d),
    opportunitiesQualified: n(row.opportunities_qualified),
    municipalities: n(row.municipalities),
  };
}

const pubRes = await fetch(`${BASE}/api/public/catalog-stats`);
if (!pubRes.ok) {
  console.error("FAIL public catalog-stats", pubRes.status);
  process.exit(1);
}
const pub = await pubRes.json();

const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error("FAIL falta SUPABASE_SERVICE_ROLE_KEY para RPC");
  process.exit(1);
}
const sb = createClient(url, key);
const { data, error } = await sb.rpc("catalog_stats", { p_cp: null });
if (error) {
  console.error("FAIL RPC", error.message);
  process.exit(1);
}
const rpc = mapRpc(data);

const keys = Object.keys(rpc);
const drift = keys.filter((k) => pub[k] !== rpc[k] && pub[k] != null);
if (pub.primaryCount !== undefined && pub.withAnalysis > 0 && pub.primaryCount !== pub.withAnalysis) {
  drift.push(`primaryCount(${pub.primaryCount})≠withAnalysis(${pub.withAnalysis})`);
}

if (drift.length) {
  console.error("FAIL catalog-stats-parity:", drift.join("; "));
  console.error({ pub, rpc });
  process.exit(1);
}

console.log("PASS catalog-stats-parity", {
  withAnalysis: pub.withAnalysis,
  saleActiveTotal: pub.saleActiveTotal,
  new7d: pub.new7d,
});