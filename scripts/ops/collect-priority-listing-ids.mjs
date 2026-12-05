#!/usr/bin/env node
/**
 * IDs para sync prioritario (AS-363 + top N del feed por score).
 * Salida: CSV en stdout (para LISTING_IDS).
 */
import { createClient } from "@supabase/supabase-js";

const AS363 = "ee6192ee-c8d8-4e7e-aac6-d61791295de9";
const TOP_N = Number(process.env.TOP_N ?? "100");

const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error("Faltan credenciales Supabase");
  process.exit(1);
}

const supabase = createClient(url, key);

const { data, error } = await supabase
  .from("listings")
  .select("id")
  .eq("status", "active")
  .eq("operation", "sale")
  .neq("source_portal", "demo")
  .order("opportunity_score", { ascending: false, nullsFirst: false })
  .limit(TOP_N);

if (error) {
  console.error(error.message);
  process.exit(1);
}

const ids = new Set([AS363]);
for (const row of data ?? []) ids.add(row.id);

const csv = [...ids].join(",");
console.log(csv);
console.error(`priority listing_ids: ${ids.size} (top ${TOP_N} + AS-363)`);