/**
 * Comprueba que la anon key no lee tablas premium (BLOQUE 1).
 *   node --env-file=.env.local scripts/ops/verify-anon-premium-lock.mjs
 */
import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
if (!url || !anon) {
  console.error("Faltan NEXT_PUBLIC_SUPABASE_URL o NEXT_PUBLIC_SUPABASE_ANON_KEY");
  process.exit(1);
}

const sb = createClient(url, anon, { auth: { persistSession: false } });

async function probe(name, fn) {
  try {
    const r = await fn();
    const n = Array.isArray(r.data) ? r.data.length : r.data ? 1 : 0;
    const ok = r.error != null || n === 0;
    console.log(name, ok ? "OK" : "FAIL", r.error?.message ?? `rows=${n}`);
    return ok;
  } catch (e) {
    console.log(name, "OK", e.message);
    return true;
  }
}

let all = true;
for (const [table, q] of [
  ["listings", () => sb.from("listings").select("id").limit(1)],
  ["feed_showcase", () => sb.from("feed_showcase").select("listing_id").limit(1)],
  ["listing_investment", () => sb.from("listing_investment").select("listing_id").limit(1)],
  ["listing_analysis", () => sb.from("listing_analysis").select("listing_id").limit(1)],
]) {
  const ok = await probe(table, q);
  if (!ok) all = false;
}

const rpc = await sb.rpc("map_listings_in_bbox", {
  min_lng: -3.7,
  min_lat: 40.4,
  max_lng: -3.6,
  max_lat: 40.45,
  max_rows: 1,
});
const rpcOk = rpc.error != null || (rpc.data ?? []).length === 0;
console.log("map_listings_in_bbox", rpcOk ? "OK" : "FAIL", rpc.error?.message ?? `rows=${(rpc.data ?? []).length}`);
if (!rpcOk) all = false;

process.exit(all ? 0 : 1);