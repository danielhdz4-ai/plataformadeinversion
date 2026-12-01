/**
 * Estados RPC de alquiler + diagnóstico. Usa RPC que no dependen de cp_centroids.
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

const { data, error, count } = await db
  .from("listings")
  .select("id", { count: "exact", head: true })
  .eq("operation", "rent")
  .not("sqm", "is", null);
console.log("rent con sqm:", count, error?.message ?? "");

const r = await db.rpc("rent_price_by_postal");
console.log("rent_price_by_postal:", r.error ? "ERR " + r.error.message : `OK ${r.data?.length ?? 0} CPs`);

const r2 = await db.rpc("rent_reference_for_cp", { p_postal_code: "08001", p_sqm: 80 });
console.log("rent_reference_for_cp:", r2.error ? "ERR " + r2.error.message : JSON.stringify(r2.data));
