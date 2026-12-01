/**
 * Parsers CSV oficiales (MIVAU / INE / Registradores) → filas official_market_stats.
 */

function parseNumEs(raw) {
  if (raw == null || raw === "" || raw === "null") return null;
  const s = String(raw).trim();
  const hasComma = s.includes(",");
  const hasDot = s.includes(".");
  let normalized = s;
  if (hasComma && hasDot) {
    normalized = s.lastIndexOf(",") > s.lastIndexOf(".") ? s.replace(/\./g, "").replace(",", ".") : s.replace(/,/g, "");
  } else if (hasComma) {
    normalized = s.replace(",", ".");
  }
  const n = Number(normalized);
  return Number.isFinite(n) ? n : null;
}

function parseIntEs(raw) {
  const n = parseNumEs(raw);
  return n == null ? null : Math.round(n);
}

export function parseSemicolonCsv(text) {
  const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length < 2) return { headers: [], rows: [] };
  const headers = lines[0].split(";").map((h) => h.trim());
  const rows = lines.slice(1).map((line) => {
    const cols = line.split(";");
    const row = {};
    headers.forEach((h, i) => {
      row[h] = cols[i]?.trim() ?? "";
    });
    return row;
  });
  return { headers, rows };
}

function padProv(code) {
  const c = String(code ?? "").trim();
  if (!c || c === "00" || c === "null") return null;
  return c.padStart(2, "0");
}

function periodKey(year, quarter) {
  const y = parseIntEs(year);
  const q = parseIntEs(quarter);
  if (y == null || q == null) return null;
  return `${y}-Q${q}`;
}

function pickLatestPerProvince(candidates, getProv) {
  const best = new Map();
  for (const item of candidates) {
    const prov = getProv(item);
    if (!prov) continue;
    const cur = best.get(prov);
    if (!cur || item._sort > cur._sort) best.set(prov, item);
  }
  return [...best.values()];
}

/** VDP006 — valor tasado vivienda libre €/m² por provincia. */
export function parseMivauVdp006(text) {
  const { rows } = parseSemicolonCsv(text);
  const candidates = [];
  for (const r of rows) {
    if ((r.Régimen ?? r.REGIMEN ?? "").toLowerCase() !== "libre") continue;
    const prov = padProv(r.CPRO ?? r.COD_PROV);
    if (!prov) continue;
    const y = parseIntEs(r.Año ?? r.ANIO);
    const q = parseIntEs(r.Trimestre ?? r.TRIMESTRE);
    const price = parseNumEs(r.Valor ?? r.VALOR);
    if (y == null || q == null || price == null) continue;
    candidates.push({
      _sort: y * 10 + q,
      geo_code: prov,
      geo_name: r.Provincia ?? r.NOM_PROV ?? null,
      period: periodKey(y, q),
      metrics: {
        price_m2_eur: price,
        priceIndexLibre: price,
        year: y,
        quarter: q,
        regime: "Libre",
        ccaa: r["Comunidad_Autónoma"] ?? r.NOM_CCAA ?? null,
      },
    });
  }
  return pickLatestPerProvince(candidates, (x) => x.geo_code).map(({ _sort, ...rest }) => rest);
}

/** VDP003 — transacciones e importe por provincia (vivienda libre). */
export function parseMivauVdp003(text) {
  const { rows } = parseSemicolonCsv(text);
  const candidates = [];
  for (const r of rows) {
    const regime = (r.REGIMEN_VIVIENDA ?? "").toUpperCase();
    if (regime && regime !== "LIBRE") continue;
    const prov = padProv(r.COD_PROV);
    if (!prov) continue;
    const y = parseIntEs(r.ANIO);
    const q = parseIntEs(r.TRIMESTRE);
    const tx = parseIntEs(r.NUM_TRANSACCIONES);
    const amount = parseNumEs(r.IMPORTE_TRANSACCIONES_EUR);
    if (y == null || q == null) continue;
    candidates.push({
      _sort: y * 10 + q,
      geo_code: prov,
      geo_name: r.NOM_PROV ?? null,
      period: periodKey(y, q),
      metrics: {
        transactions: tx,
        transaction_value_eur_m: amount,
        year: y,
        quarter: q,
        transaction_type: r.TIPO_TRANSACCION ?? null,
      },
    });
  }
  return pickLatestPerProvince(candidates, (x) => x.geo_code).map(({ _sort, ...rest }) => rest);
}

/** VDP004 — precio medio suelo urbano €/m² (provincia, tramo &lt;1000 hab como referencia estable). */
export function parseMivauVdp004(text) {
  const { rows } = parseSemicolonCsv(text);
  const candidates = [];
  for (const r of rows) {
    if ((r.NIVEL_TERRITORIAL ?? "").toUpperCase() !== "PROVINCIA") continue;
    const prov = padProv(r.COD_PROV);
    if (!prov) continue;
    const tram = (r.TRAMO_POBLACION ?? "").toLowerCase();
    if (!tram.includes("menor 1000")) continue;
    const y = parseIntEs(r.ANIO);
    const q = parseIntEs(r.TRIMESTRE);
    const land = parseNumEs(r.PRECIO_MEDIO_SUELO_EUR_M2);
    if (y == null || q == null || land == null) continue;
    candidates.push({
      _sort: y * 10 + q,
      geo_code: prov,
      geo_name: r.NOM_PROV ?? null,
      period: periodKey(y, q),
      metrics: {
        urban_land_price_m2_eur: land,
        year: y,
        quarter: q,
        population_band: r.TRAMO_POBLACION,
      },
    });
  }
  return pickLatestPerProvince(candidates, (x) => x.geo_code).map(({ _sort, ...rest }) => rest);
}

/**
 * Registradores — CSV con columnas variables; detecta provincia + trimestre + €/m².
 * Devuelve última fila por provincia (viviendas si hay columna de tipo).
 */
export function parseRegistradoresCompraventa(text) {
  const lines = text.split(/\r?\n/).filter((l) => l.trim());
  if (lines.length < 2) return [];
  const sep = lines[0].includes(";") ? ";" : ",";
  const headers = lines[0].split(sep).map((h) => h.trim().toLowerCase());
  const idxProv =
    headers.findIndex((h) => /provincia|provincia_ine|cpro/.test(h)) ??
    headers.findIndex((h) => h === "provincia");
  const idxYear = headers.findIndex((h) => /año|anio|year/.test(h));
  const idxQ = headers.findIndex((h) => /trimestre|quarter|t\./.test(h));
  const idxM2 = headers.findIndex((h) => /precio.*m2|metro|€\/m2|eur.*m2/.test(h));
  const idxOps = headers.findIndex((h) => /operaciones|numero|nº|transacciones/.test(h));
  const idxTipo = headers.findIndex((h) => /tipo|inmueble|bien/.test(h));

  const candidates = [];
  for (let i = 1; i < lines.length; i++) {
    const cols = lines[i].split(sep);
    if (idxTipo >= 0) {
      const tipo = (cols[idxTipo] ?? "").toLowerCase();
      if (tipo && !tipo.includes("vivienda") && tipo !== "residencial") continue;
    }
    let prov = null;
    if (idxProv >= 0) {
      const raw = cols[idxProv]?.trim();
      if (/^\d{1,2}$/.test(raw)) prov = padProv(raw);
      else {
        const m = raw?.match(/\b(\d{2})\b/);
        prov = m ? m[1] : null;
      }
    }
    if (!prov) continue;
    const y = idxYear >= 0 ? parseIntEs(cols[idxYear]) : null;
    const q = idxQ >= 0 ? parseIntEs(cols[idxQ]) : null;
    const m2 = idxM2 >= 0 ? parseNumEs(cols[idxM2]) : null;
    const ops = idxOps >= 0 ? parseIntEs(cols[idxOps]) : null;
    const sort = (y ?? 0) * 10 + (q ?? 0);
    candidates.push({
      _sort: sort,
      geo_code: prov,
      geo_name: cols[idxProv]?.trim() ?? null,
      period: y != null && q != null ? periodKey(y, q) : `file-${i}`,
      metrics: {
        price_m2_eur: m2,
        transactions: ops,
        year: y,
        quarter: q,
        provider: "registradores",
      },
    });
  }
  return pickLatestPerProvince(candidates, (x) => x.geo_code).map(({ _sort, ...rest }) => rest);
}

/** INE tablas simples — agregado nacional + por provincia si detecta código. */
export function parseIneTabular(text, metricKey) {
  const lines = text.split(/\r?\n/).filter((l) => l.trim());
  const dataStart = lines.findIndex((l) => l.includes(";") && !l.startsWith(" "));
  if (dataStart < 0) return { national: null, provinces: [] };
  const sep = lines[dataStart].includes(";") ? ";" : ",";
  const headers = lines[dataStart].split(sep).map((h) => h.trim());
  const idxProv = headers.findIndex((h) => /provincia|codigo.*prov/.test(h.toLowerCase()));
  const idxVal = headers.findIndex((h, i) => i > 0 && /total|valor|data|dato/i.test(h));
  const rows = lines.slice(dataStart + 1, dataStart + 5000);
  const provinces = [];
  let nationalVal = null;
  for (const line of rows) {
    const cols = line.split(sep);
    const val = parseNumEs(cols[idxVal >= 0 ? idxVal : cols.length - 1]);
    if (val == null) continue;
    if (idxProv >= 0) {
      const prov = padProv(cols[idxProv]);
      if (prov) {
        provinces.push({
          geo_code: prov,
          geo_name: cols[idxProv],
          period: new Date().toISOString().slice(0, 7),
          metrics: { [metricKey]: val },
        });
      }
    } else if (nationalVal == null) nationalVal = val;
  }
  const national = nationalVal != null
    ? {
        geo_code: "ES",
        geo_name: "España",
        period: new Date().toISOString().slice(0, 7),
        metrics: { [metricKey]: nationalVal },
      }
    : null;
  return { national, provinces };
}