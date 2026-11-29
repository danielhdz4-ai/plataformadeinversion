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
  .from("listings")
  .select("id,title,sqm,price,postal_code,source_portal,scraped_at")
  .eq("status", "active")
  .eq("operation", "sale")
  .not("sqm", "is", null)
  .eq("postal_code", "08001")
  .order("price", { ascending: true })
  .limit(400);
const p = (data ?? []).map((r) => ({
  m2: Math.round(Number(r.price) / Number(r.sqm)),
  sqm: r.sqm,
  price: r.price,
  p: r.source_portal,
  t: (r.title ?? "").slice(0, 40),
}));
p.sort((a, b) => a.m2 - b.m2);
console.log("percentiles €/m² 08001:");
for (const q of [0, 5, 10, 25, 50, 75, 90, 95, 100]) {
  const idx = Math.min(p.length - 1, Math.floor((q / 100) * p.length));
  console.log(`${String(q).padStart(3)}% -> ${p[idx]?.m2}`);
}
console.log("\n10 más baratos:", JSON.stringify(p.slice(0, 10)));
console.log("\n10 más caros:", JSON.stringify(p.slice(-10)));
