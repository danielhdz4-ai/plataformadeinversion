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

const { data } = await db
  .from("official_market_stats")
  .select("source,geo_level,geo_code,geo_name,period,metrics,scraped_at")
  .limit(20);
console.log("official_market_stats:", data?.length, "filas (muestra)");
console.log(JSON.stringify(data?.slice(0, 6), null, 1).slice(0, 1500));
const { count } = await db.from("official_market_stats").select("*", { count: "exact", head: true });
console.log("total", count);
const { data: lvl } = await db.from("official_market_stats").select("source,geo_level").limit(3000);
const agg = {};
for (const r of lvl ?? []) agg[`${r.source}/${r.geo_level}`] = (agg[`${r.source}/${r.geo_level}`] ?? 0) + 1;
console.log(JSON.stringify(agg));
