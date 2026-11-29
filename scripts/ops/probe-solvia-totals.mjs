// ¿Cuántos inmuebles hay realmente en Solvia por provincia? Prueba totales de búsqueda.
import { fetchSolviaProvinces } from "../../apps/web/lib/scraper-runtime/scrapers/lib/solvia-api.mjs";

const API = "https://www.solvia.es/api";
const body = (id, page, size) => ({
  idProvincia: String(id),
  tipoOperacion: "COMPRA",
  paginacion: { numeroPagina: page, tamanoPagina: size },
});

const provinces = await fetchSolviaProvinces();
let grand = 0;
for (const p of provinces) {
  const r = await fetch(`${API}/inmuebles/v2/buscarInmuebles`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      Origin: "https://www.solvia.es",
      Referer: "https://www.solvia.es/es/comprar/viviendas",
      "User-Agent": "Mozilla/5.0",
    },
    body: JSON.stringify(body(p.id, 0, 24)),
  });
  if (!r.ok) {
    console.log(p.nombre, "HTTP", r.status);
    continue;
  }
  const d = await r.json();
  const pag = d.paginacion ?? d.paginacionDTO ?? null;
  const total =
    pag?.numeroTotalResultados ?? null;
  grand += Number(total ?? 0);
  if (Number(total ?? 0) > 0)
    console.log(p.nombre.padEnd(16), "total", total, "keys", pag ? Object.keys(pag).join(",") : "none");
}
console.log("suma aprox", grand);
