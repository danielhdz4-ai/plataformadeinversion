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
const { data } = await db.rpc("_x").then(() => ({ data: null })).catch(() => ({ data: null }));
// Comprobación directa de la consulta usada en loadListingM2MedianByPostal
const { data: rows, error } = await db
  .from("listings")
  .select("price, sqm")
  .eq("postal_code", "08001")
  .eq("status", "active")
  .eq("operation", "sale")
  .not("sqm", "is", null)
  .gt("sqm", 25)
  .lt("sqm", 600)
  .limit(800);
console.log("error", error?.message ?? null, "filas", rows?.length);
const m2 = rows.map((r) => Number(r.price) / Number(r.sqm)).filter((v) => Number.isFinite(v) && v > 300 && v < 25000).sort((a, b) => a - b);
console.log("n", m2.length, "mediana", m2[Math.floor(m2.length / 2)]);
