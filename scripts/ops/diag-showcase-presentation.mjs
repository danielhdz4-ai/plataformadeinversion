/**
 * Cuellos de presentación vitrina (requiere RPC diag_feed_showcase_presentation en prod).
 *   node --env-file=.env.local scripts/ops/diag-showcase-presentation.mjs [--cap=20|60]
 */
import { createClient } from "@supabase/supabase-js";

const capArg = process.argv.find((a) => a.startsWith("--cap="));
const cityCap = capArg ? Number(capArg.split("=")[1]) : 60;

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error("Faltan credenciales");
  process.exit(2);
}
const sb = createClient(url, key);

const { data: meta } = await sb.from("feed_showcase_meta").select("*").eq("id", 1).maybeSingle();
console.log("Meta antes:", meta);

const { data, error } = await sb.rpc("diag_feed_showcase_presentation", { p_city_cap: cityCap });
if (error) {
  console.error("RPC no disponible (aplica migración v18 en Supabase):", error.message);
  process.exit(1);
}
console.log(`Diagnóstico presentación (city_cap=${cityCap}):`, JSON.stringify(data, null, 2));

const { data: refreshed, error: rErr } = await sb.rpc("refresh_feed_showcase");
if (rErr) console.warn("refresh:", rErr.message);
else console.log("refresh_feed_showcase filas:", refreshed);

const { data: meta2 } = await sb.from("feed_showcase_meta").select("*").eq("id", 1).maybeSingle();
console.log("Meta después refresh:", meta2);