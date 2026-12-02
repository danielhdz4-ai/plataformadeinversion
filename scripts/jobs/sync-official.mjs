/**
 * Sync fuentes oficiales P0 → official_market_stats (service role).
 * Run: node scripts/jobs/sync-official.mjs
 */
import { createHash } from "crypto";
import { createClient } from "@supabase/supabase-js";
import {
  parseIneTabular,
  parseMivauVdp003,
  parseMivauVdp004,
  parseMivauVdp006,
  parseMivauVdp001Serpavi,
  parseRegistradoresCompraventa,
} from "./lib/parse-official-csv.mjs";
import { fetchIneWstempusTable } from "./lib/fetch-ine-wstempus.mjs";
import { fetchRegistradoresCompraventaCsv } from "./lib/fetch-registradores-ckan.mjs";

const SOURCES = [
  {
    id: "mivau-vdp006",
    url: "https://cdn.mivau.gob.es/portal-web-mivau/Datos_MIVAU/CSV/VDP006_01.csv",
    geo_level: "province",
    parse: parseMivauVdp006,
    required: true,
  },
  {
    id: "mivau-vdp003",
    url: "https://cdn.mivau.gob.es/portal-web-mivau/Datos_MIVAU/CSV/VDP003_01.csv",
    geo_level: "province",
    parse: parseMivauVdp003,
    required: true,
  },
  {
    id: "mivau-vdp004",
    url: "https://cdn.mivau.gob.es/portal-web-mivau/Datos_MIVAU/CSV/VDP004_01.csv",
    geo_level: "province",
    parse: parseMivauVdp004,
    required: true,
  },
  {
    id: "ine-vte-39364",
    url: "https://www.ine.es/jaxiT3/files/t/csv_bd/39364.csv",
    geo_level: "province",
    wstempusTable: 39364,
    metricKey: "tourist_homes_index",
    parse: (text) => {
      const { national, provinces } = parseIneTabular(text, "tourist_homes_index");
      return { provinces, national };
    },
    required: false,
  },
  {
    id: "ine-irav-72975",
    url: "https://www.ine.es/jaxiT3/files/t/csv_bd/72975.csv",
    geo_level: "province",
    wstempusTable: 72975,
    metricKey: "rent_index_yoy_pct",
    parse: (text) => {
      const { national, provinces } = parseIneTabular(text, "rent_index_yoy_pct");
      return { provinces, national };
    },
    required: false,
  },
  {
    id: "mivau-serpavi-vdp001",
    url: "https://cdn.mivau.gob.es/portal-web-mivau/Datos_MIVAU/CSV/VDP001_01.csv",
    geo_level: "municipality",
    parse: (text) => ({ provinces: parseMivauVdp001Serpavi(text) }),
    required: false,
  },
  {
    id: "registradores-compraventa",
    url: "https://opendata.registradores.org/dataset/eu/dataset/3d2cc420-3aa4-482e-8114-834511aae1c7/resource/b779dd2c-db5c-4771-9a50-571bf04ecb15/download",
    geo_level: "province",
    parse: (text) => ({ provinces: parseRegistradoresCompraventa(text) }),
    required: false,
  },
];

const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error("Missing SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY");
  process.exit(1);
}

const supabase = createClient(url, key);
const CHUNK = 120;

async function fetchText(src) {
  const res = await fetch(src.url, {
    headers: { "User-Agent": "RadarInversion-official-sync/1.0 (github-actions)" },
    redirect: "follow",
  });
  if (!res.ok) throw new Error(`${src.id} HTTP ${res.status}`);
  const text = await res.text();
  if (text.includes("<html") && text.length < 80000) {
    throw new Error(`${src.id} returned HTML (blocked or redirect)`);
  }
  return text;
}

function toUpsertRows(src, parsed, file_hash) {
  const scraped_at = new Date().toISOString();
  const base = { source: src.id, geo_level: src.geo_level, source_url: src.url, file_hash, scraped_at };
  const provinces = parsed.provinces ?? parsed;
  const rows = (Array.isArray(provinces) ? provinces : []).map((p) => ({
    ...base,
    geo_code: p.geo_code,
    geo_name: p.geo_name ?? null,
    period: p.period,
    metrics: p.metrics,
  }));
  if (parsed.national) {
    rows.push({
      ...base,
      geo_level: "national",
      geo_code: "ES",
      geo_name: parsed.national.geo_name ?? "España",
      period: parsed.national.period,
      metrics: parsed.national.metrics,
    });
  }
  return rows;
}

const only = (process.env.OFFICIAL_SOURCES_ONLY ?? "")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);
const activeSources =
  only.length > 0 ? SOURCES.filter((s) => only.includes(s.id)) : SOURCES;
if (only.length > 0 && activeSources.length === 0) {
  console.error(`OFFICIAL_SOURCES_ONLY sin coincidencias: ${only.join(", ")}`);
  process.exit(1);
}

let failures = 0;

async function upsertRows(src, rows, file_hash) {
  if (rows.length === 0) throw new Error(`${src.id}: 0 filas`);
  for (let i = 0; i < rows.length; i += CHUNK) {
    const chunk = rows.slice(i, i + CHUNK);
    const { error } = await supabase.from("official_market_stats").upsert(chunk, {
      onConflict: "source,geo_level,geo_code,period",
    });
    if (error) throw new Error(error.message);
  }
  console.log(`OK ${src.id} rows=${rows.length} hash=${file_hash.slice(0, 8)}`);
}

for (const src of activeSources) {
  try {
  if (src.id === "registradores-compraventa") {
    const ckan = await fetchRegistradoresCompraventaCsv();
    if (!ckan) throw new Error("sin CSV vía CKAN ni URL directa");
    const file_hash = createHash("sha256").update(ckan.text).digest("hex");
    const rows = toUpsertRows(
      { ...src, url: ckan.resourceUrl },
      { provinces: ckan.provinces },
      file_hash
    );
    await upsertRows(src, rows, file_hash);
    continue;
  }

  let parsed = null;
  let file_hash = "wstempus";
  try {
    const text = await fetchText(src);
    file_hash = createHash("sha256").update(text).digest("hex");
    parsed = src.parse(text);
  } catch (csvErr) {
    console.warn(`${src.id} CSV:`, csvErr instanceof Error ? csvErr.message : csvErr);
  }

  if ((!parsed || (parsed.provinces?.length ?? 0) === 0) && src.wstempusTable) {
    try {
      parsed = await fetchIneWstempusTable(src.wstempusTable, src.metricKey);
      file_hash = createHash("sha256").update(`wstempus-${src.wstempusTable}`).digest("hex");
    } catch (apiErr) {
      throw new Error(
        `CSV y wstempus fallaron: ${apiErr instanceof Error ? apiErr.message : apiErr}`
      );
    }
  }

  if (!parsed) throw new Error(`${src.id}: sin datos (CSV y API)`);

    const rows = toUpsertRows(src, parsed, file_hash);
    await upsertRows(src, rows, file_hash);
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    console.error(`FAIL ${src.id}: ${msg}`);
    if (src.required) failures++;
  }
}

if (failures > 0) process.exit(1);