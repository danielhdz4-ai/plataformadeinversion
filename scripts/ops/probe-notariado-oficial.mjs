/** Extrae los informes de precios de vivienda desde la página de estadísticas del Notariado. */
const UA = { "User-Agent": "Mozilla/5.0 Chrome/131", Accept: "text/html" };
const r = await fetch("https://www.notariado.org/portal/viviendas-e-inmuebles", { headers: UA });
const html = await r.text();

// Bloques de noticias/documentos
const docs = [...new Set([...html.matchAll(/(?:href|data-url)="([^"]+)"/g)].map((m) => m[1]))].filter((h) =>
  /document|agrupacion|estadistic|informe|indice|precio/i.test(h)
);
console.log("DOCUMENTOS:");
for (const d of docs.slice(0, 20)) console.log("  ", d.slice(0, 200));

const text = html.replace(/<script[\s\S]*?<\/script>/gi, " ").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
const i = text.search(/vivienda/i);
console.log("\nTEXTO:", text.slice(i, i + 1200));
