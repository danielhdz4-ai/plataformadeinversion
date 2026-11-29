/**
 * Sonda de fuentes gratuitas de ALQUILER (nacional, provincial y municipal).
 */
const get = async (u, as = "json") => {
  const r = await fetch(u, {
    headers: { "User-Agent": "Mozilla/5.0 Chrome/121", Accept: "application/json,text/csv,*/*" },
    signal: AbortSignal.timeout(30000),
  });
  return { status: r.status, body: as === "json" ? await r.text() : await r.text() };
};

// 1) Índice de Precios de Vivienda en Alquiler (IPVA, op. 432)
await get("https://servicios.ine.es/wstempus/js/ES/TABLAS_OPERACION/432").then((r) =>
  console.log("\n== IPVA (432) tablas ==", r.status, r.body.slice(0, 900))
);

// 2) Índice de Referencia de Arrendamientos de Vivienda (IRA, op. 481)
await get("https://servicios.ine.es/wstempus/js/ES/TABLAS_OPERACION/481").then((r) =>
  console.log("\n== IRA (481) tablas ==", r.status, r.body.slice(0, 1200))
);

// 3) MIVAU: alquiler medio por municipio (Sistema Estatal de Referencia del Precio del Alquiler)
await get("https://cdn.mivau.gob.es/portal-web-mivau/Datos_MIVAU/CSV/VDP012_01.csv", "csv").then((r) =>
  console.log("\n== MIVAU VDP012 (alquiler) ==", r.status, r.body.slice(0, 400).replace(/\s+/g, " "))
);

// 4) SERPAVI (Generalitat) — dataset CSV vía portal de datos abiertos
await get(
  "https://analisi.transparenciacatalunya.cat/api/views/metadata/v1?limit=5&q=serpavi",
  "json"
).then((r) => console.log("\n== Socrata búsqueda SERPAVI ==", r.status, r.body.slice(0, 600)));
