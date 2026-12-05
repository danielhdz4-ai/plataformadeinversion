#!/usr/bin/env node
/**
 * EXPLAIN (ANALYZE, BUFFERS) de listings_in_polygon_page — Madrid centro ~2 km.
 * Requiere DATABASE_URL (o SUPABASE_DB_PASSWORD + ref) en .env.local.
 *
 * Uso:
 *   node --env-file=.env.local scripts/ops/explain-polygon-madrid-2km.mjs
 *   node --env-file=.env.local scripts/ops/explain-polygon-madrid-2km.mjs --before-geometry-cast
 */
import { readFileSync, existsSync } from "node:fs";
import postgres from "postgres";

function env() {
  return readFileSync(".env.local", "utf8")
    .split(/\r?\n/)
    .reduce((a, l) => {
      const i = l.indexOf("=");
      if (i > 0) a[l.slice(0, i).trim()] = l.slice(i + 1).trim();
      return a;
    }, {});
}

const lat = 40.4168;
const lng = -3.7038;
const dLat = 0.018;
const dLng = 0.018 / Math.cos((lat * Math.PI) / 180);
const geojson = JSON.stringify({
  type: "Polygon",
  coordinates: [
    [
      [lng - dLng, lat - dLat],
      [lng + dLng, lat - dLat],
      [lng + dLng, lat + dLat],
      [lng - dLng, lat + dLat],
      [lng - dLng, lat - dLat],
    ],
  ],
});

const useLegacyCast = process.argv.includes("--before-geometry-cast");

const e = { ...env(), ...process.env };
let url = e.DATABASE_URL || e.SUPABASE_DB_URL;
if (!url && e.SUPABASE_DB_PASSWORD) {
  const ref =
    e.SUPABASE_PROJECT_REF ||
    (e.NEXT_PUBLIC_SUPABASE_URL ?? "").match(/https:\/\/([a-z0-9]+)\.supabase\.co/)?.[1];
  if (ref) url = `postgresql://postgres:${e.SUPABASE_DB_PASSWORD}@db.${ref}.supabase.co:5432/postgres`;
}

if (!url) {
  console.error("Falta DATABASE_URL en .env.local");
  process.exit(1);
}

const sql = postgres(url, { max: 1 });

const pageQuery = useLegacyCast
  ? `
explain (analyze, buffers, format text)
select l.id
from public.listings l
cross join (
  select extensions.st_setsrid(extensions.st_geomfromgeojson($1), 4326)::geometry as g
) p
where l.geom is not null
  and l.operation = 'sale'
  and l.status in ('active', 'demo')
  and (l.geom::geometry && p.g)
  and extensions.st_intersects(l.geom::geometry, p.g)
order by l.id
limit 500 offset 0;
`
  : `
explain (analyze, buffers, format text)
select * from public.listings_in_polygon_page($1, 500, 0);
`;

console.log(useLegacyCast ? "=== ANTES (cast geometry por fila) ===" : "=== DESPUÉS (geography + GiST) ===");
console.log("Polígono Madrid ~2 km", geojson.slice(0, 80), "…");
const rows = await sql.unsafe(pageQuery, [geojson]);
for (const r of rows) console.log(r["QUERY PLAN"]);
await sql.end();