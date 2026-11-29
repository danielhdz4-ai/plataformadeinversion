import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
for (const line of readFileSync("apps/web/.env.local", "utf8").split(/\r?\n/)) {
  if (!line.includes("=") || line.trim().startsWith("#")) continue;
  const i = line.indexOf("=");
  if (!process.env[line.slice(0, i).trim()]) process.env[line.slice(0, i).trim()] = line.slice(i + 1).trim();
}
const { createClient } = require("../../apps/web/node_modules/@supabase/supabase-js");
const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);
const { data } = await db.from("notary_stats").select("postal_code,period,price_m2,avg_price,avg_surface,es_estimado,raw").in("postal_code", ["08001", "41001", "08013", "28004"]);
for (const r of data ?? []) {
  console.log(r.postal_code, r.period, "m2", r.price_m2, "avg", r.avg_price, "surf", r.avg_surface, "estim", r.es_estimado, "| place:", r.raw?.portal?.placeName);
}
