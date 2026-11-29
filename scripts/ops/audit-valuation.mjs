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

const { data: cs } = await db.from("census_sections").select("*").limit(4);
console.log("census_sections", JSON.stringify(cs, null, 1).slice(0, 1200));

const { data: nt } = await db.from("notary_stats").select("*").limit(3);
console.log("\nnotary_stats", JSON.stringify(nt, null, 1).slice(0, 1500));
const { count: nAll } = await db.from("notary_stats").select("*", { count: "exact", head: true });
const { data: cps } = await db.from("notary_stats").select("postal_code").limit(2000);
console.log("notary_stats total", nAll, "CPs distintos", new Set((cps ?? []).map((c) => c.postal_code)).size);

const { data: cc } = await db.from("catastro_cache").select("*").limit(2);
console.log("\ncatastro_cache", JSON.stringify(cc, null, 1).slice(0, 900));

// Valoración vs precio: muestra de CPs con notariado
for (const cp of ["08001", "08013", "28004", "41001"]) {
  const { data: n } = await db.from("notary_stats").select("*").eq("postal_code", cp).limit(1);
  const { data: ls } = await db
    .from("listings")
    .select("price,sqm,title")
    .eq("postal_code", cp)
    .eq("status", "active")
    .eq("operation", "sale")
    .not("sqm", "is", null)
    .limit(400);
  const rows = ls ?? [];
  const priceM2 = rows.map((r) => Number(r.price) / Number(r.sqm));
  const avg = priceM2.reduce((a, b) => a + b, 0) / Math.max(1, priceM2.length);
  const med = priceM2.sort((a, b) => a - b)[Math.floor(priceM2.length / 2)] ?? 0;
  const nrow = n?.[0];
  console.log(
    `CP ${cp}: notarial €/m²=${nrow?.price_m2 ?? "—"} avgPrice=${nrow?.avg_price ?? "—"} avgSurf=${nrow?.avg_surface ?? "—"} estimado=${nrow?.es_estimado} | anuncios €/m² media=${Math.round(avg)} mediana=${Math.round(med)} (n=${rows.length})`
  );
}
