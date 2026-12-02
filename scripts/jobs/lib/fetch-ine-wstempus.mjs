/**
 * Fallback INE cuando el CSV jaxiT3 no parsea o falla TLS.
 * API pública: https://servicios.ine.es/wstempus/js/ES
 */

function parseNum(raw) {
  if (raw == null || raw === "") return null;
  const n = Number(String(raw).replace(",", "."));
  return Number.isFinite(n) ? n : null;
}

function padProv(code) {
  const c = String(code ?? "").trim();
  if (!/^\d{1,2}$/.test(c) || c === "00") return null;
  return c.padStart(2, "0");
}

function periodFromRow(d) {
  const fecha = d.Fecha ?? d.T3_Periodo ?? d.Periodo ?? null;
  if (fecha != null && String(fecha).length >= 4) return String(fecha).slice(0, 7);
  const y = d.Anyo ?? d.Año ?? d.ANO;
  const m = d.Mes ?? d.PeriodoMensual;
  if (y != null && m != null) return `${y}-${String(m).padStart(2, "0")}`;
  return new Date().toISOString().slice(0, 7);
}

/**
 * @param {number|string} tableId
 * @param {string} metricKey
 */
export async function fetchIneWstempusTable(tableId, metricKey, nult = 96) {
  const url = `https://servicios.ine.es/wstempus/js/ES/DATOS_TABLA/${tableId}?nult=${nult}&tip=AM`;
  const res = await fetch(url, {
    headers: { "User-Agent": "RadarInversion-official-sync/1.0 (github-actions)" },
    signal: AbortSignal.timeout(120_000),
  });
  if (!res.ok) throw new Error(`INE wstempus ${tableId} HTTP ${res.status}`);
  const data = await res.json();
  if (!Array.isArray(data) || data.length === 0) return { national: null, provinces: [] };

  /** @type {Map<string, { geo_code: string, geo_name: string | null, period: string, metrics: Record<string, number>, _sort: string }>} */
  const latestByProv = new Map();
  let national = null;

  for (const d of data) {
    const val = parseNum(d.Valor ?? d.ValorDecimal ?? d.Data);
    if (val == null) continue;
    const nombre = String(d.Nombre ?? d.NOMBRE ?? "").trim();
    const codigo = String(d.Codigo ?? d.CODIGO ?? d.FK_Unidad ?? "").trim();
    const period = periodFromRow(d);

    const prov =
      padProv(codigo.length <= 2 ? codigo : null) ??
      (codigo.length >= 2 ? padProv(codigo.slice(0, 2)) : null);

    if (prov) {
      const prev = latestByProv.get(prov);
      if (!prev || period > prev._sort) {
        latestByProv.set(prov, {
          geo_code: prov,
          geo_name: nombre || null,
          period,
          metrics: { [metricKey]: val, ine_table_id: Number(tableId) },
          _sort: period,
        });
      }
      continue;
    }

    if (!national && /total nacional|españa|nacional/i.test(nombre)) {
      national = {
        geo_code: "ES",
        geo_name: "España",
        period,
        metrics: { [metricKey]: val, ine_table_id: Number(tableId) },
      };
    }
  }

  const provinces = [...latestByProv.values()].map(({ _sort, ...rest }) => rest);
  return { national, provinces };
}