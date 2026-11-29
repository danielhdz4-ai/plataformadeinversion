/**
 * Valores reales: IPVA por municipio (INE 432) y por provincia, en euros/m²/mes.
 * Comprueba si son niveles (€) o índices, para poder usarlos como referencia directa.
 */
const base = "https://servicios.ine.es/wstempus/js/ES";
const get = async (u) => (await fetch(u, { signal: AbortSignal.timeout(45000) })).json();

// Variables (unidades) de la tabla municipal
const vars = await get(`${base}/VARIABLES_TABLA/59060`);
console.log("variables tabla 59060:", vars.length);
for (const v of vars.slice(0, 8)) console.log(`  [${v.Id}] ${v.Nombre}`);

// Últimos datos: un municipio grande
const datos = await get(`${base}/DATOS_TABLA/59060?nult=1&tip=AM`);
const madrid = datos.filter((d) => /madrid/i.test(d.Nombre)).slice(0, 4);
console.log("\nmuestra Madrid:", JSON.stringify(madrid, null, 1).slice(0, 1500));

// Provincias
const prov = await get(`${base}/DATOS_TABLA/59058?nult=1&tip=AM`);
console.log("\nprovincias n=", prov.length, JSON.stringify(prov.slice(0, 2), null, 1).slice(0, 900));

// IRA nacional
const ira = await get(`${base}/DATOS_TABLA/72975?nult=1&tip=AM`);
console.log("\nIRA:", JSON.stringify(ira, null, 1).slice(0, 700));
