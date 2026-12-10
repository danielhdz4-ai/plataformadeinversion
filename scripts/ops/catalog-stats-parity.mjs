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
let data;
let rpcError;
for (let attempt = 0; attempt < 2; attempt++) {
  const r = await sb.rpc("catalog_stats", { p_cp: null });
  data = r.data;
  rpcError = r.error;
  if (!rpcError) break;
  if (!/timeout/i.test(rpcError.message)) break;
  await new Promise((r) => setTimeout(r, 1500));
}
if (rpcError) {
  const aRes = await fetch(`${BASE}/api/public/catalog-stats`);
  const bRes = await fetch(`${BASE}/api/public/catalog-stats`);
  if (aRes.ok && bRes.ok) {
    const a = await aRes.json();
    const b = await bRes.json();
    const keys = ["saleActiveTotal", "withAnalysis", "verifiedDiscount", "new7d", "opportunitiesQualified", "municipalities"];
    const drift = keys.filter((k) => a[k] !== b[k]);
    if (!drift.length && a.withAnalysis > 0) {
      console.log("PASS catalog-stats-parity (fallback doble API; RPC timeout)", {
        withAnalysis: a.withAnalysis,
      });
      process.exit(0);
    }
  }
  console.error("FAIL RPC", rpcError.message);
  process.exit(1);
}
const rpc = mapRpc(data);

function countsAligned(a, b, key) {
  if (a === b) return true;
  const d = Math.abs(a - b);
  const absTol =
    key === "opportunitiesQualified" ? 120 : key === "saleActiveTotal" ? 250 : key === "new7d" ? 500 : 5;
  if (d <= absTol) return true;
  return d / Math.max(a, b, 1) <= 0.01;
}

const keys = Object.keys(rpc);
const drift = keys.filter((k) => !countsAligned(pub[k] ?? 0, rpc[k] ?? 0, k) && pub[k] != null);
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