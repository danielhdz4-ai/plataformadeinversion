/** ¿De dónde salieron los 108 CPs de notary_stats? Inspecciona raw para hallar la fuente real. */
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const env = readFileSync("apps/web/.env.local", "utf8");
const u = env.match(/^NEXT_PUBLIC_SUPABASE_URL=(.*)$/m)[1].trim();
const k = env.match(/^SUPABASE_SERVICE_ROLE_KEY=(.*)$/m)[1].trim();
const { createClient } = require("../../apps/web/node_modules/@supabase/supabase-js");
const db = createClient(u, k);

const { data, count } = await db.from("notary_stats").select("*", { count: "exact" }).limit(4);
console.log("filas:", count);
for (const row of data ?? []) {
  const raw = row.raw ?? {};
  console.log("\nCP", row.postal_code, "| m2", row.price_m2, "| ops", row.operations_count, "| periodo", row.period, "| estimado", row.es_estimado);
  console.log("  raw keys:", Object.keys(raw).join(",").slice(0, 160));
  console.log("  portal:", JSON.stringify(raw.portal ?? raw.provider ?? raw.source ?? null).slice(0, 200));
  console.log("  url:", JSON.stringify(raw.url ?? raw.sourceUrl ?? raw.href ?? null).slice(0, 160));
}

const { data: providers } = await db.from("notary_stats").select("raw").limit(200);
const srcs = new Set();
for (const r of providers ?? []) {
  const raw = r.raw ?? {};
  srcs.add(String(raw.source ?? raw.provider ?? raw.via ?? raw.origin ?? "?").slice(0, 40));
}
console.log("\nfuentes distintas:", [...srcs].join(" | "));
