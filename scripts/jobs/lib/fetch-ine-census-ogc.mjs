/**
 * Descarga secciones censales INE vía OGC API Features (Secciones_2024).
 * Atribución: «Seccionado cedido por el Instituto Nacional de Estadística» (CC BY 4.0).
 */

const COLLECTION = "WMS_INE_SECCIONES_G01:Secciones_2024";
const ITEMS_BASE = `https://www.ine.es/geoserver/ogc/features/v1/collections/${encodeURIComponent(COLLECTION)}/items`;

/**
 * @param {string} provinceCode CPRO INE (2 dígitos, ej. "08", "28")
 * @param {{ limit?: number; maxPages?: number }} opts
 */
export async function fetchIneCensusSectionsByProvince(provinceCode, opts = {}) {
  const cpro = String(provinceCode).padStart(2, "0");
  const limit = opts.limit ?? Number(process.env.INE_OGC_LIMIT ?? 200);
  const maxPages = opts.maxPages ?? Number(process.env.INE_OGC_MAX_PAGES ?? 500);
  const rows = [];
  let url = `${ITEMS_BASE}?f=json&limit=${limit}&filter=${encodeURIComponent(`CPRO='${cpro}'`)}`;
  let pages = 0;

  while (url && pages < maxPages) {
    const res = await fetch(url, {
      headers: { "User-Agent": "RadarInversion-INE/1.0 (github-actions)" },
    });
    if (!res.ok) throw new Error(`INE OGC HTTP ${res.status}`);
    const data = await res.json();
    const features = data.features ?? [];
    if (features.length === 0 && pages === 0) break;

    for (const f of features) {
      const row = featureToImportRow(f);
      if (row) rows.push(row);
    }

    const next = data.links?.find((l) => l.rel === "next")?.href;
    url = next ?? null;
    pages++;
    if (url) await new Promise((r) => setTimeout(r, 250));
  }

  return { provinceCode: cpro, count: rows.length, rows, pages };
}

/**
 * @param {GeoJSON.Feature} f
 */
export function featureToImportRow(f) {
  const p = f?.properties;
  const geom = f?.geometry;
  if (!p?.CUSEC || !geom) return null;
  const cpro = String(p.CPRO ?? "").padStart(2, "0");
  return {
    cusec: String(p.CUSEC).trim(),
    province_code: cpro,
    municipality_name: p.NMUN ?? null,
    section_name: p.CSEC != null ? `${p.NMUN ?? ""} · sec. ${p.CSEC}`.trim() : (p.NMUN ?? null),
    postal_codes: [],
    metrics_year: null,
    source_url:
      "https://www.ine.es/geoserver/ogc/features/v1/collections/WMS_INE_SECCIONES_G01:Secciones_2024",
    metrics: {},
    geojson: geom,
  };
}