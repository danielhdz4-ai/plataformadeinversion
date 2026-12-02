/**
 * P0.6 — Importa geometría + stub de métricas de todas las secciones INE de una provincia.
 *
 * Uso:
 *   node scripts/jobs/sync-ine-census-province.mjs 08
 *   node scripts/jobs/sync-ine-census-province.mjs 28 --dry-run
 *
 * Requiere SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY (GitHub Secrets en CI).
 */
import { createClient } from "@supabase/supabase-js";
import { fetchIneCensusSectionsByProvince } from "./lib/fetch-ine-census-ogc.mjs";

const province = process.argv[2];
const dryRun = process.argv.includes("--dry-run");

if (!province || !/^\d{1,2}$/.test(province)) {
  console.error("Uso: sync-ine-census-province.mjs <CPRO 2 dígitos> [--dry-run]");
  process.exit(1);
}

const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

console.log(`INE secciones provincia ${province} (dryRun=${dryRun})…`);
const { count, rows, pages } = await fetchIneCensusSectionsByProvince(province);
console.log(`Descargadas ${count} secciones (${pages} páginas INE OGC)`);

if (dryRun) {
  console.log(JSON.stringify({ ok: true, dryRun: true, count, sample: rows.slice(0, 2).map((r) => r.cusec) }));
  process.exit(0);
}

if (!url || !key) {
  console.error("Missing SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY");
  process.exit(1);
}

const supabase = createClient(url, key);
let upserted = 0;
let failed = 0;

for (const row of rows) {
  const geojson = JSON.stringify(row.geojson);
  const { error } = await supabase.rpc("upsert_census_section_geom", {
    p_cusec: row.cusec,
    p_province_code: row.province_code,
    p_municipality_name: row.municipality_name,
    p_section_name: row.section_name,
    p_postal_codes: row.postal_codes ?? [],
    p_metrics: row.metrics ?? {},
    p_metrics_year: row.metrics_year ?? null,
    p_source_url: row.source_url ?? null,
    p_geojson: geojson,
  });
  if (error?.message?.includes("upsert_census_section_geom")) {
    console.error(
      "Missing RPC upsert_census_section_geom — apply supabase/scripts/census-sections-full.sql"
    );
    process.exit(1);
  }
  if (error) {
    failed++;
    if (failed <= 5) console.error(row.cusec, error.message);
    continue;
  }
  upserted++;
  if (upserted % 250 === 0) console.log("…", upserted);
}

console.log(JSON.stringify({ ok: failed === 0, province, upserted, failed, downloaded: count }));
process.exit(failed > 0 ? 1 : 0);