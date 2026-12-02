/**
 * Salud INE (P0.6 / tablas opcionales). Exit 0 si API + OGC responden; 1 si caído.
 * GitHub Actions: .github/workflows/watch-ine.yml
 */
const CHECKS = [
  {
    id: "ine_portal",
    url: "https://www.ine.es/",
    ok: (res) => res.status > 0 && res.status < 500,
  },
  {
    id: "ine_wstempus",
    url: "https://servicios.ine.es/wstempus/js/ES/DATOS_TABLA/72975?nult=1&tip=AM",
    ok: async (res) => {
      if (!res.ok) return false;
      const text = await res.text();
      return text.startsWith("[") || text.startsWith("{");
    },
  },
  {
    id: "ine_ogc_secciones",
    url:
      "https://www.ine.es/geoserver/ogc/features/v1/collections/WMS_INE_SECCIONES_G01:Secciones_2024/items?f=json&limit=1&filter=" +
      encodeURIComponent("CPRO='08'"),
    ok: async (res) => {
      if (!res.ok) return false;
      const j = await res.json();
      return Array.isArray(j?.features) && j.features.length > 0;
    },
  },
];

const out = [];
let bad = 0;

for (const check of CHECKS) {
  try {
    const res = await fetch(check.url, {
      redirect: "follow",
      signal: AbortSignal.timeout(35_000),
      headers: { "User-Agent": "RadarInversion-watch-ine/1.0" },
    });
    const pass = await check.ok(res);
    out.push({ id: check.id, url: check.url, status: res.status, ok: pass });
    if (!pass) bad++;
  } catch (e) {
    bad++;
    out.push({
      id: check.id,
      url: check.url,
      error: e instanceof Error ? e.message : String(e),
      ok: false,
    });
  }
}

console.log(
  JSON.stringify(
    {
      ok: bad === 0,
      degraded: bad > 0 && bad < CHECKS.length,
      checkedAt: new Date().toISOString(),
      out,
    },
    null,
    2
  )
);
process.exit(bad > 0 ? 1 : 0);