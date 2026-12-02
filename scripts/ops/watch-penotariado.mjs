/**
 * Salud del portal penotariado (P0.4). Exit 0 si responde HTML/redirect; 1 si 502/timeout.
 * Uso en cron: node scripts/ops/watch-penotariado.mjs
 */
const URLS = [
  "https://www.penotariado.com/inmobiliario/es/home",
  "https://www.penotariado.com/inmobiliario/es/mapa-precio-real-vivienda",
];

const out = [];
let bad = 0;
for (const u of URLS) {
  try {
    const res = await fetch(u, { redirect: "follow", signal: AbortSignal.timeout(25_000) });
    const ok = res.status < 500;
    out.push({ url: u, status: res.status, ok });
    if (!ok) bad++;
  } catch (e) {
    bad++;
    out.push({ url: u, error: e instanceof Error ? e.message : String(e), ok: false });
  }
}

console.log(JSON.stringify({ ok: bad === 0, checkedAt: new Date().toISOString(), out }, null, 2));
process.exit(bad > 0 ? 1 : 0);