#!/usr/bin/env node
/**
 * Páginas shadow (× ENGINE_SHADOW_LIMIT) para cubrir ventas activas + colchón.
 */
import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
const pageSize = Number(process.env.ENGINE_SHADOW_LIMIT ?? "500");
const bufferPages = Number(process.env.ENGINE_SHADOW_BUFFER_PAGES ?? "4");

if (!url || !key) {
  console.error("Faltan credenciales Supabase");
  process.exit(1);
}

const supabase = createClient(url, key);
const { count, error } = await supabase
  .from("listings")
  .select("id", { count: "exact", head: true })
  .eq("status", "active")
  .eq("operation", "sale");

if (error) {
  console.error(error.message);
  process.exit(1);
}

const active = count ?? 0;
const pages = Math.max(1, Math.ceil(active / pageSize) + bufferPages);
console.log(JSON.stringify({ active, pageSize, pages }));