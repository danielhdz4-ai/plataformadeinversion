/**
 * Sonda de fuentes oficiales de precio de vivienda (venta y alquiler) en España.
 * Descarga una muestra pequeña y reporta formato + columnas detectadas.
 */
const hdr = { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/121 Safari/537.36" };

const SOURCES = [
  {
    id: "mivau-vdp006",
    label: "MIVAU · Precio vivienda libre (€/m²) por municipio",
    url: "https://cdn.mivau.gob.es/portal-web-mivau/Datos_MIVAU/CSV/VDP006_01.csv",
  },
  {
    id: "mivau-vdp002",
    label: "MIVAU · Índice precios vivienda",
    url: "https://cdn.mivau.gob.es/portal-web-mivau/Datos_MIVAU/CSV/VDP002_01.csv",
  },
  {
    id: "ine-var",
    label: "INE API · Variación precios vivienda (econ)",
    url: "https://servicios.ine.es/wstempus/js/ES/DATOS_TABLA/74850?nult=1",
  },
  {
    id: "ine-alquiler-muni",
    label: "INE API · índice alquiler municipal (tabla 34463)",
    url: "https://servicios.ine.es/wstempus/js/ES/DATOS_TABLA/34463?nult=1",
  },
];

for (const s of SOURCES) {
  try {
    const res = await fetch(s.url, { headers: hdr, signal: AbortSignal.timeout(20000) });
    const txt = await res.text();
    const lines = txt.split(/\r?\n/);
    console.log(`\n== ${s.id} (${res.status}, ${txt.length} B) ==`);
    console.log("headers:", res.headers.get("content-type"), "| lineas:", lines.length);
    for (const l of lines.slice(0, 3)) console.log("  ", l.slice(0, 220));
  } catch (e) {
    console.log(`\n== ${s.id} ERROR: ${e.message}`);
  }
}
