/**
 * Descubre las tablas INE de vivienda (venta y alquiler) y sus dimensiones.
 */
const base = "https://servicios.ine.es/wstempus/js/ES";
const get = async (u) => (await fetch(u, { signal: AbortSignal.timeout(25000) })).json();

const ops = await get(`${base}/OPERACIONES_DISPONIBLES`);
const vivienda = ops.filter((o) => /viviend|alquiler|precio|valor tasado|indice de precios/i.test(`${o.Nombre} ${o.Descripcion ?? ""}`));
console.log("operaciones vivienda:", vivienda.length);
for (const o of vivienda) console.log(` - [${o.Id}] ${o.Nombre}`);

// Tablas de la operación 251 (IPV) y de precios de vivienda
for (const opId of vivienda.slice(0, 8).map((o) => o.Id)) {
  const tabs = await get(`${base}/TABLAS_OPERACION/${opId}`).catch(() => []);
  console.log(`\n== op ${opId}: ${tabs.length} tablas`);
  for (const t of tabs.slice(0, 6)) {
    console.log(`   [${t.Id}] ${t.Nombre} (${t.Codigo ?? ""})`);
  }
}
