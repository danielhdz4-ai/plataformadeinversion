/**
 * Verifica el esquema REAL del proyecto (hace falta para los SQL manuales).
 */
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

const probe = async (label, fn) => {
  try {
    const { data, count, error } = await fn();
    console.log(`${label.padEnd(28)} ${error ? "ERR " + error.message : `OK ${count ?? (Array.isArray(data) ? data.length : "?")}`}`);
  } catch (e) {
    console.log(`${label.padEnd(28)} EXC ${e.message}`);
  }
};

await probe("listings", () => db.from("listings").select("id", { count: "exact", head: true }));
await probe("cp_centroids", () => db.from("cp_centroids").select("*", { count: "exact", head: true }));
await probe("cp_centroids(label)", () => db.from("cp_centroids").select("label").limit(1));
await probe("rent (count)", () => db.from("listings").select("id", { count: "exact", head: true }).eq("operation", "rent"));

// Municipio: ¿en qué columna conviene agrupar?
const { data: sample } = await db
  .from("listings")
  .select("city,postal_code,geometry_city")
  .eq("operation", "rent")
  .limit(5);
console.log("\nmuestra rent:", JSON.stringify(sample));
