/**
 * Fuentes GRATUITAS con €/m² real (alquiler/venta) en España.
 * Solo comprobamos disponibilidad y formato.
 */
const hdr = { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/121 Safari/537.36", Accept: "*/*" };
const tryUrl = async (id, url, as = "json") => {
  try {
    const r = await fetch(url, { headers: hdr, signal: AbortSignal.timeout(30000) });
    const t = await r.text();
    console.log(`\n== ${id} (${r.status}) ${url.slice(0, 110)}`);
    console.log("   ", t.slice(0, 420).replace(/\s+/g, " "));
    return { ok: r.ok, status: r.status, body: t };
  } catch (e) {
    console.log(`\n== ${id} ERROR ${e.message}`);
    return null;
  }
};

// 1) MIVAU SERPAVI (alquiler €/m² por municipio/sección)
await tryUrl("mivau-serpavi-vdp001", "https://cdn.mivau.gob.es/portal-web-mivau/Datos_MIVAU/CSV/VDP001_01.csv");
await tryUrl("mivau-vdp012", "https://cdn.mivau.gob.es/portal-web-mivau/Datos_MIVAU/CSV/VDP012_01.csv");

// 2) Idealista open data (histórico €/m² por provincia desde fuentes abiertas)
await tryUrl("idealista-provincias", "https://www.idealista.com/informe-precios-vivienda/");
await tryUrl("fotocasa-indice", "https://www.fotocasa.es/indice-precio-vivienda/espana/todas-las-provincias");

// 3) Datos.gob.es: buscar datasets de precio de vivienda/alquiler
await tryUrl("datosgob-precio-vivienda", "https://datos.gob.es/apidata/catalog/dataset/title/precio%20vivienda?_pageSize=5");
await tryUrl("datosgob-alquiler", "https://datos.gob.es/apidata/catalog/dataset/title/alquiler?_pageSize=5");

// 4) Junta de Andalucía: precio €/m² alquiler por municipio (open data)
await tryUrl(
  "andalucia-alquiler",
  "https://www.juntadeandalucia.es/datosabiertos/portal/api/3/action/package_search?q=alquiler&rows=3"
);

// 5) Comunidad de Madrid: precio medio vivienda (open data)
await tryUrl(
  "madrid-open",
  "https://datos.comunidad.madrid/api/3/action/package_search?q=precio%20vivienda&rows=3"
);
