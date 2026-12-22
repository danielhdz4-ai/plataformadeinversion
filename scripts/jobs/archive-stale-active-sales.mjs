/**
 * Archiva ventas activas sin señal del scraper en N días (cartera envejecida).
 * Luego refresca feed_showcase + snapshot KPI.
 *
 *   node --env-file=.env.local scripts/jobs/archive-stale-active-sales.mjs [días=21]
 */
import { createClient } from "@supabase/supabase-js";
import { loadJobEnv } from "./lib/load-env.mjs";

loadJobEnv();
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const svc = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !svc) {
  console.error("Faltan NEXT_PUBLIC_SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY");
  process.exit(1);
}

const days = Math.max(7, Math.min(60, Number(process.argv[2] || 21)));
const supabase = createClient(url, svc, { auth: { persistSession: false, autoRefreshToken: false } });

const { data: archived, error: archErr } = await supabase.rpc("archive_stale_active_sales", {
  p_max_age_days: days,
});
if (archErr) {
  console.error("archive_stale_active_sales:", archErr.message);
  process.exit(1);
}
console.log("archived:", archived);

const { data: refreshed, error: refErr } = await supabase.rpc("refresh_feed_showcase");
if (refErr) {
  console.error("refresh_feed_showcase:", refErr.message);
  process.exit(1);
}
console.log("feed_showcase rows:", refreshed);

const { data: meta } = await supabase.from("feed_showcase_meta").select("showcase_count, refreshed_at").eq("id", 1).maybeSingle();
console.log("meta:", meta);