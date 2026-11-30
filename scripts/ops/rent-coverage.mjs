/**
 * Cobertura de venta activa con referencia de alquiler por CP.
 */
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
for (const path of ["apps/web/.env.local", ".env.local", "/tmp/vercel-prod.env"]) {
  try {
    for (const line of readFileSync(path, "utf8").split(/\r?\n/)) {
      if (!line.includes("=") || line.trim().startsWith("#")) continue;
      const i = line.indexOf("=");
      if (!process.env[line.slice(0, i).trim()])
        process.env[line.slice(0, i).trim()] = line.slice(i + 1).trim();
    }
    if (process.env.SUPABASE_SERVICE_ROLE_KEY) break;
  } catch {}
}
const { createClient } = require("../../apps/web/node_modules/@supabase/supabase-js");
const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);

const sales = [];
for (let from = 0; ; from += 1000) {
  const { data } = await db
    .from("listings")
    .select("postal_code")
    .eq("status", "active")
    .eq("operation", "sale")
    .not("postal_code", "is", null)
    .range(from, from + 999);
  if (!data?.length) break;
  sales.push(...data);
  if (data.length < 1000) break;
}

const { data: rentRows, error } = await db.rpc("rent_price_by_postal");
if (error) {
  console.error(error.message);
  process.exit(1);
}
const rentCps = new Set((rentRows ?? []).map((r) => r.postal_code));
let covered = 0;
const missing = new Map();
for (const s of sales) {
  const pc = s.postal_code;
  if (rentCps.has(pc)) covered++;
  else missing.set(pc, (missing.get(pc) ?? 0) + 1);
}
const sortedMissing = [...missing.entries()].sort((a, b) => b[1] - a[1]).slice(0, 15);
console.log("ventas activas con CP:", sales.length);
console.log("CPs con renta ref:", rentCps.size);
console.log(
  "anuncios con ref CP:",
  covered,
  `(${((covered / sales.length) * 100).toFixed(1)}%)`
);
console.log("\nCPs sin ref (top):");
for (const [cp, n] of sortedMissing) console.log(cp, n);