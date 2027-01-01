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
    /** En VDP003 el importe ya viene en millones de € (coma decimal), no en euros. */
    const amountRaw = parseNumEs(r.IMPORTE_TRANSACCIONES_EUR);
    const amountM = amountRaw != null && amountRaw > 0 ? amountRaw : null;
    if (y == null || q == null) continue;
    candidates.push({
      _sort: y * 10 + q,
      geo_code: prov,
      geo_name: r.NOM_PROV ?? null,
      period: periodKey(y, q),
      metrics: {
        transactions: tx,
        transaction_value_eur_m: amountM,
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

/** IRAV (72975): serie nacional de variación interanual del índice de alquiler. */
export function parseIneIrav72975(text) {
  const lines = text.split(/\r?\n/).filter((l) => l.trim());
  const sep = lines.some((l) => l.includes("\t")) ? "\t" : ";";
  let best = null;
  for (const line of lines) {
    const cols = line.split(sep).map((c) => c.trim());
    if (cols.length < 3) continue;
    if (!/^variación anual$/i.test(cols[0])) continue;
    const period = cols[1];
    if (!/^\d{4}M\d{2}$/.test(period)) continue;
    const val = parseNumEs(cols[2]);
    if (val == null) continue;
    if (!best || period > best.period) {
      best = { period, val };
    }
  }
  if (!best) return { national: null, provinces: [] };
  return {
    national: {
      geo_code: "ES",
      geo_name: "España",
      period: best.period,
      metrics: { rent_index_yoy_pct: best.val },
    },
    provinces: [],
  };
}

/**
 * VTE (39364): variación interanual del stock de viviendas turísticas por provincia.
 */
export function parseIneVte39364(text) {
  const lines = text.split(/\r?\n/).filter((l) => l.trim());
  const sep = lines.some((l) => l.includes("\t")) ? "\t" : ";";
  /** @type {Map<string, { geo_name: string, byPeriod: Map<string, number> }>} */
  const byProv = new Map();

  for (const line of lines) {
    const cols = line.split(sep).map((c) => c.trim());
    if (cols.length < 6) continue;
    const metric = cols[3];
    if (metric !== "Viviendas turísticas") continue;
    const provLabel = cols[2] || cols[1];
    if (!provLabel || /total nacional/i.test(provLabel)) continue;
    const m = /^(\d{2})\s/.exec(provLabel);
    const prov = m ? padProv(m[1]) : null;
    if (!prov) continue;
    const period = cols[4];
    if (!/^\d{4}M\d{2}$/.test(period)) continue;
    const val = parseNumEs(cols[5]);
    if (val == null || val <= 0) continue;
    let entry = byProv.get(prov);
    if (!entry) {
      entry = { geo_name: provLabel.replace(/^\d{2}\s*/, ""), byPeriod: new Map() };
      byProv.set(prov, entry);
    }
    entry.byPeriod.set(period, val);
  }

  const provinces = [];
  for (const [geo_code, { geo_name, byPeriod }] of byProv) {
    const periods = [...byPeriod.keys()].sort();
    const latest = periods[periods.length - 1];
    if (!latest) continue;
    const y = parseInt(latest.slice(0, 4), 10);
    const m = latest.slice(5, 7);
    const prevKey = `${y - 1}M${m}`;
    const cur = byPeriod.get(latest);
    const prev = byPeriod.get(prevKey);
    if (cur == null || prev == null || prev <= 0) continue;
    const yoy = ((cur - prev) / prev) * 100;
    provinces.push({
      geo_code,
      geo_name,
      period: latest,
      metrics: { tourist_homes_yoy_pct: Math.round(yoy * 10) / 10 },
    });
  }
  return { national: null, provinces };
}

/** INE tablas simples — agregado nacional + por provincia si detecta código. */
export function parseIneTabular(text, metricKey) {
  const lines = text.split(/\r?\n/).filter((l) => l.trim());
  const sep = lines.some((l) => l.includes(";")) ? ";" : ",";
  /** @type {Map<string, { geo_code: string, geo_name: string, period: string, metrics: Record<string, number>, _sort: string }>} */
  const latestByProv = new Map();
  let national = null;

  for (const line of lines) {
    if (!line.includes(sep)) continue;
    const cols = line
      .split(sep)
      .map((c) => c.replace(/^"|"$/g, "").trim())
      .filter(Boolean);
    if (cols.length < 2) continue;

    const numeric = cols.map(parseNumEs).filter((n) => n != null);
    if (numeric.length === 0) continue;
    const val = numeric[numeric.length - 1];

    const provCol = cols.find((c) => /^\d{2}$/.test(c));
    const prov = provCol ? padProv(provCol) : null;
    const label = cols[0] ?? "";
    const period =
      cols.find((c) => /^\d{4}M\d{2}$/.test(c)) ??
      cols.find((c) => /^\d{4}$/.test(c)) ??
      new Date().toISOString().slice(0, 7);

    if (prov) {
      const prev = latestByProv.get(prov);
      if (!prev || String(period) > prev._sort) {
        latestByProv.set(prov, {
          geo_code: prov,
          geo_name: cols.find((c) => c !== prov && !/^\d/.test(c[0] ?? "x")) ?? label,
          period: String(period),
          metrics: { [metricKey]: val },
          _sort: String(period),
        });
      }
      continue;
    }

    if (!national && /total nacional|españa|^nacional$/i.test(label)) {
      national = {
        geo_code: "ES",
        geo_name: "España",
        period: String(period),
        metrics: { [metricKey]: val },
      };
    }
  }

  const provinces = [...latestByProv.values()].map(({ _sort, ...rest }) => rest);
  return { national, provinces };
}

function stripBom(text) {
  return text.charCodeAt(0) === 0xfeff ? text.slice(1) : text;
}

/**
 * MIVAU VDP001 — agregado municipal SERPAVI (rentas declaradas en IRPF).
 * COD_POSTAL en el fichero = código municipio INE (5 dígitos), no CP postal.
 */
export function parseMivauVdp001Serpavi(text) {
  const { rows } = parseSemicolonCsv(stripBom(text));
  /** @type {Map<string, { _sort: number, geo_code: string, geo_name: string | null, period: string, metrics: Record<string, unknown> }>} */
  const byMunYear = new Map();

  for (const r of rows) {
    if ((r.TIPO_VIVIENDA ?? "").toUpperCase() !== "COLECTIVA") continue;
    const mun = String(r.COD_POSTAL ?? "").trim();
    if (!/^\d{5}$/.test(mun)) continue;
    const prov = padProv(r.COD_PROVINCIA);
    if (!prov || mun.slice(0, 2) !== prov) continue;
    const year = parseIntEs(r.AÑO ?? r.ANIO);
    if (year == null) continue;
    const elemento = (r.ELEMENTO ?? "").toUpperCase();
    const medida = (r.TIPO_MEDIDA ?? "").toUpperCase();
    const val = parseNumEs(r.VALOR);
    if (val == null) continue;

    const key = `${mun}|${year}`;
    let bucket = byMunYear.get(key);
    if (!bucket) {
      bucket = {
        _sort: year,
        geo_code: mun,
        geo_name: r.NOMBRE_MUNICIPIO ?? null,
        period: String(year),
        metrics: {
          province_code: prov,
          province_name: r.PROVINCIA ?? null,
          housing_kind: "COLECTIVA",
          year,
        },
      };
      byMunYear.set(key, bucket);
    }

    if (elemento === "PRECIO") {
      if (medida === "MEDIANA") bucket.metrics.rent_monthly_median_eur = val;
      else if (medida === "PERCENT25") bucket.metrics.rent_monthly_p25_eur = val;
      else if (medida === "PERCENT75") bucket.metrics.rent_monthly_p75_eur = val;
    } else if (elemento === "SUPERFICIE" && medida === "MEDIANA") {
      bucket.metrics.surface_median_m2 = val;
    } else if (elemento === "VIVIENDA" && medida === "MEDIANA") {
      bucket.metrics.contracts_median = Math.round(val);
    }
  }

  const latestPerMun = new Map();
  for (const item of byMunYear.values()) {
  if (
      item.metrics.rent_monthly_median_eur == null ||
      item.metrics.surface_median_m2 == null ||
      Number(item.metrics.surface_median_m2) <= 0
    ) {
      continue;
    }
    const rentM2 =
      Number(item.metrics.rent_monthly_median_eur) / Number(item.metrics.surface_median_m2);
    item.metrics.rent_m2_month = Math.round(rentM2 * 100) / 100;
    if (item.metrics.rent_monthly_p25_eur != null && item.metrics.surface_median_m2 != null) {
      item.metrics.rent_m2_p25 =
        Math.round((Number(item.metrics.rent_monthly_p25_eur) / Number(item.metrics.surface_median_m2)) * 100) /
        100;
    }
    if (item.metrics.rent_monthly_p75_eur != null && item.metrics.surface_median_m2 != null) {
      item.metrics.rent_m2_p75 =
        Math.round((Number(item.metrics.rent_monthly_p75_eur) / Number(item.metrics.surface_median_m2)) * 100) /
        100;
    }
    const cur = latestPerMun.get(item.geo_code);
    if (!cur || item._sort > cur._sort) latestPerMun.set(item.geo_code, item);
  }

  return [...latestPerMun.values()].map(({ _sort, ...rest }) => rest);
}