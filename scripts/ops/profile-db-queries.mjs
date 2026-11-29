// Instrumenta las consultas a Supabase dentro de las rutas de zona (sin tocar prod).
// Mide cada fase: listings_in_polygon, query, summaries, pins.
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

const time = async (label, fn) => {
  const t = Date.now();
  const v = await fn();
  console.log(`${label.padEnd(34)} ${Date.now() - t} ms${v != null ? `  (${Array.isArray(v) ? v.length : v} filas)` : ""}`);
  return v;
};

// Polígono ~6 km alrededor de Sevilla centro (CP 41001).
const ring = [];
const R = 0.055;
for (let a = 0; a < 64; a++) {
  const th = (a / 64) * Math.PI * 2;
  ring.push([-5.9845 + R * Math.cos(th) * 1.28, 37.3891 + R * Math.sin(th)]);
}
ring.push(ring[0]);
const geojson = JSON.stringify({ type: "Polygon", coordinates: [ring] });

const ids = await time("listings_in_polygon", async () => {
  const r = await db.rpc("listings_in_polygon", { geojson });
  if (r.error) throw new Error(r.error.message);
  return (r.data ?? []).map((x) => x.id);
});

const rows = await time("select listings IN ids", async () => {
  const r = await db
    .from("listings")
    .select(
      "id,title,price,sqm,bedrooms,source_portal,thumbnail_url,postal_code,city,scraped_at,property_kind,listing_investment(rent_est,roi_gross,rent_confidence,comparables_count)"
    )
    .in("id", ids.slice(0, 500))
    .eq("status", "active")
    .eq("operation", "sale");
  if (r.error) throw new Error(r.error.message);
  return r.data;
});

await time("listings_pins_by_ids (200)", async () => {
  const r = await db.rpc("listings_pins_by_ids", { ids: (rows ?? []).slice(0, 200).map((x) => x.id) });
  if (r.error) throw new Error(r.error.message);
  return r.data;
});

await time("count by CP", async () => {
  const r = await db
    .from("listings")
    .select("id", { count: "exact", head: true })
    .eq("postal_code", "41001")
    .eq("status", "active")
    .eq("operation", "sale");
  return r.count;
});
