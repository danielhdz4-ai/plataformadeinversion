/**
 * Refresca `catalog_stats_snapshot` (KPIs globales sin RPC lenta).
 *   node --env-file=.env.local scripts/ops/refresh-catalog-stats-snapshot.mjs
 */
import { createClient } from "@supabase/supabase-js";
import { loadJobEnv } from "../jobs/lib/load-env.mjs";

loadJobEnv();
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const svc = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !svc) {
  console.error("Faltan NEXT_PUBLIC_SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY");
  process.exit(1);
}
const admin = createClient(url, svc, { auth: { persistSession: false, autoRefreshToken: false } });
const { error } = await admin.rpc("refresh_catalog_stats_snapshot");
if (error) {
  console.error(error.message);
  process.exit(1);
}
const { data } = await admin.from("catalog_stats_snapshot").select("*").eq("id", 1).maybeSingle();
console.log(JSON.stringify(data, null, 2));