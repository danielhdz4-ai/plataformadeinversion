/**
 * Busca endpoints de datos (precios por CP) en los chunks del portal del notariado.
 */
const home = "https://www.penotariado.com/inmobiliario/es/home";
const h = await (await fetch(home)).text();
const scripts = [...new Set([...h.matchAll(/src="(\/inmobiliario\/_next\/static\/chunks\/[^"]+\.js)"/g)].map((m) => m[1]))];
const hits = new Set();
for (const s of scripts.slice(0, 45)) {
  try {
    const js = await (await fetch(new URL(s, home))).text();
    for (const m of js.matchAll(/(?:fetch\(|url:\s*|axios\.[a-z]+\(|["'`])(\/api\/[^"'`)\s]+)/g)) hits.add(m[1]);
    for (const m of js.matchAll(/(https?:\/\/[^"'`\s]+(?:api|service|arcgis|feature)[^"'`\s]*)/gi)) hits.add(m[1]);
  } catch {}
}
console.log([...hits].slice(0, 40).join("\n"));
