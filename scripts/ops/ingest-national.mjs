// Importación nacional por portal (sin Playwright), a escala y con saneo de precios.
// Uso: node scripts/ops/ingest-national.mjs solvia|hipoges [maxListings]
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
for (const line of readFileSync("apps/web/.env.local", "utf8").split(/\r?\n/)) {
  if (!line.includes("=") || line.trim().startsWith("#")) continue;
  const i = line.indexOf("=");
  const k = line.slice(0, i).trim();
  if (!process.env[k]) process.env[k] = line.slice(i + 1).trim();
}

const { createClient } = require("../../apps/web/node_modules/@supabase/supabase-js");
globalThis.__PI_CREATE_SUPABASE__ = (url, key) => createClient(url, key);

const portal = process.argv[2] ?? "solvia";
const limit = process.argv[3] ? Number(process.argv[3]) : undefined;
const lib = "../../apps/web/lib/scraper-runtime/scrapers/lib";

const t0 = Date.now();
if (portal === "solvia") {
  const { runSolviaSale } = await import(`${lib}/run-solvia-scrape.mjs`);
  const r = await runSolviaSale({ maxPages: 9999, limit });
  console.log(JSON.stringify(r));
} else if (portal === "hipoges") {
  const { runHipogesSale } = await import(`${lib}/run-hipoges-scrape.mjs`);
  const r = await runHipogesSale({ maxPages: 300, limit });
  console.log(JSON.stringify(r));
} else {
  console.error("portal no soportado (solvia | hipoges)");
  process.exit(1);
}
console.log(`duración ${Math.round((Date.now() - t0) / 1000)}s`);
