/**
 * Backfill: código postal de los anuncios que ya están en BD a partir de su URL.
 * pisos.com incluye el CP en el slug: /piso-casco_historico09003-65010594898_108900/
 * Idempotente: solo toca filas sin CP válido.
 */
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
for (const line of readFileSync("apps/web/.env.local", "utf8").split(/\r?\n/)) {
  if (!line.includes("=") || line.trim().startsWith("#")) continue;
  const i = line.indexOf("=");
  if (!process.env[line.slice(0, i).trim()]) process.env[line.slice(0, i).trim()] = line.slice(i + 1).trim();
}
const { createClient } = require("../../apps/web/node_modules/@supabase/supabase-js");
const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);

/** Mismo patrón que postalCodeFromPisosUrl en scripts/scrapers/lib/parse-pisos-ld.mjs */
function postalFromUrl(url) {
  if (!url) return null;
  const m = String(url).match(/(0[1-9]\d{3}|[1-4]\d{4}|5[0-2]\d{3})-\d{9,12}_\d+/);
  return m ? m[1] : null;
}

const rows = [];
for (let from = 0; ; from += 1000) {
  const { data, error } = await db
    .from("listings")
    .select("id,source_url,postal_code,operation")
    .or("postal_code.is.null,postal_code.eq.")
    .range(from, from + 999);
  if (error) throw new Error(error.message);
  if (!data?.length) break;
  rows.push(...data);
  if (data.length < 1000) break;
}
console.log("sin CP:", rows.length);

const updates = rows
  .map((r) => ({ id: r.id, cp: postalFromUrl(r.source_url), op: r.operation }))
  .filter((r) => r.cp);

const byOp = { sale: 0, rent: 0 };
let done = 0;
for (let i = 0; i < updates.length; i += 200) {
  const batch = updates.slice(i, i + 200);
  await Promise.all(
    batch.map(async (u) => {
      const { error } = await db.from("listings").update({ postal_code: u.cp }).eq("id", u.id);
      if (error) return;
      byOp[u.op] = (byOp[u.op] ?? 0) + 1;
      done++;
    })
  );
  if (i % 2000 === 0) console.log(`  …${done}/${updates.length}`);
}
console.log("CP rellenados:", byOp, "total", done);
