/**
 * Prueba REAL de las fuentes gratuitas que dan €/m² de venta/alquiler:
 *  - Catastro: descarga masiva mensual (CAT) por provincia → superficie y uso de cada inmueble.
 *  - OpenStreetMap / Overpass: inventario de vivienda en venta y en alquiler por municipio.
 *  - INE: IPVA municipal/provincial (índice del alquiler, para tendencia).
 */
const hdr = { "User-Agent": "RadarInversionBot/1.0 (contacto@radarinversion.com)", Accept: "*/*" };
const show = (id, s) => console.log(`\n== ${id} ==\n`, s);

// 1) Catastro: fichero provincial disponible? (HEAD)
for (const prov of ["08", "28", "41"]) {
  const url = `https://www.catastro.hacienda.gob.es/INSPIRE/BUILDINGS/${prov}/${prov}_BUILDINGPART_2025_01_01.zip`;
  try {
    const r = await fetch(url, { method: "HEAD", headers: hdr, signal: AbortSignal.timeout(20000) });
    console.log(`catastro ${prov}: ${r.status} ${r.headers.get("content-length") ?? ""} ${r.headers.get("content-type") ?? ""}`);
  } catch (e) {
    console.log(`catastro ${prov}: ERR ${e.message}`);
  }
}

// 2) Overpass: contar viviendas en venta/alquiler (clave: price/operation) en un municipio
const q = `[out:json][timeout:60];
area["name"="Sevilla"]["admin_level"="8"]->.a;
(
  nwr["building"](area.a);
);
out count;`;
try {
  const r = await fetch("https://overpass-api.de/api/interpreter", {
    method: "POST",
    headers: { ...hdr, "Content-Type": "text/plain" },
    body: q,
    signal: AbortSignal.timeout(90000),
  });
  const t = await r.text();
  show("overpass sevilla buildings", `${r.status} ${t.slice(0, 300)}`);
} catch (e) {
  show("overpass", `ERR ${e.message}`);
}

// 3) INE IPVA: municipio y provincia en una sola llamada (últimos periodos)
try {
  const r = await fetch("https://servicios.ine.es/wstempus/js/ES/DATOS_TABLA/59060?nult=2&tip=A", {
    headers: hdr,
    signal: AbortSignal.timeout(60000),
  });
  const j = await r.json();
  const all = Array.isArray(j) ? j : [j];
  console.log(`\nine ipva mun: ${r.status} series=${all.length}`);
  const idx = all.filter((s) => /Índice/.test(s.Nombre)).slice(0, 3);
  for (const s of idx) console.log("  ", s.Nombre, JSON.stringify(s.Data?.slice(-2)));
} catch (e) {
  console.log("ine err", e.message);
}
