/** Recalcula public.feed_showcase (top N verificados primero). */
import { createClient } from "@supabase/supabase-js";
import { loadJobEnv } from "./lib/load-env.mjs";

loadJobEnv();
const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error("Faltan credenciales Supabase");
  process.exit(1);
}
const supabase = createClient(url, key, { auth: { persistSession: false } });
const t0 = Date.now();
const { data, error } = await supabase.rpc("refresh_feed_showcase");
if (error) {
  console.error("refresh_feed_showcase FAIL:", error.message);
  process.exit(1);
}
console.log(JSON.stringify({ ok: true, rows: data, ms: Date.now() - t0 }));
