/**
 * Sonda del Notariado: el portal hace mantenimiento o bloquea.
 * Comprueba si el host responde y que no se escriba nada estimado como real.
 */
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const env = readFileSync("apps/web/.env.local", "utf8");
const u = env.match(/^NEXT_PUBLIC_SUPABASE_URL=(.*)$/m)[1].trim();
const k = env.match(/^SUPABASE_SERVICE_ROLE_KEY=(.*)$/m)[1].trim();
const { createClient } = require("../../apps/web/node_modules/@supabase/supabase-js");
const db = createClient(u, k);

const probe = await fetch("https://www.penotariado.com/inmobiliario/es/home", {
  headers: { "User-Agent": "Mozilla/5.0 Chrome/131" },
  redirect: "follow",
});
const html = await probe.text();
const mantenimiento = /mantenimiento|no est[aá] disponible|Blocked/i.test(html);
console.log(`portal: HTTP ${probe.status} · mantenimiento=${mantenimiento}`);

const { data: rows } = await db.from("notary_stats").select("postal_code, es_estimado, period");
const real = (rows ?? []).filter((r) => !r.es_estimado).length;
const est = (rows ?? []).filter((r) => r.es_estimado).length;
console.log(`notary_stats: ${real} reales · ${est} estimados de ${rows?.length ?? 0}`);
