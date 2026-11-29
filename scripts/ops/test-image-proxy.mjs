// Diagnóstico del proxy de imágenes contra URLs REALES de la base de datos.
// Uso: node scripts/ops/test-image-proxy.mjs [baseUrl] [muestrasPorPortal]
import { readFileSync } from "node:fs";

const BASE = process.argv[2] ?? "https://radarinversion.com";
const PER = Number(process.argv[3] ?? 6);

const env = Object.fromEntries(
  readFileSync("apps/web/.env.local", "utf8")
    .split(/\r?\n/)
    .filter((l) => l.includes("=") && !l.trim().startsWith("#"))
    .map((l) => {
      const i = l.indexOf("=");
      return [l.slice(0, i).trim(), l.slice(i + 1).trim()];
    })
);

const H = { apikey: env.SUPABASE_SERVICE_ROLE_KEY, Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}` };
const r = await fetch(
  `${env.NEXT_PUBLIC_SUPABASE_URL}/rest/v1/listings?select=source_portal,thumbnail_url&status=eq.active&thumbnail_url=not.is.null&limit=3000`,
  { headers: H }
);
const rows = await r.json();

const byPortal = new Map();
for (const row of rows) {
  const list = byPortal.get(row.source_portal) ?? [];
  if (list.length < PER) list.push(row.thumbnail_url);
  byPortal.set(row.source_portal, list);
}

const summary = [];
for (const [portal, urls] of byPortal) {
  let ok = 0;
  const failures = [];
  for (const u of urls) {
    const proxied = `${BASE}/api/image-proxy?u=${encodeURIComponent(u)}`;
    const t = Date.now();
    try {
      const res = await fetch(proxied, { redirect: "follow" });
      const ct = res.headers.get("content-type") ?? "";
      const ms = Date.now() - t;
      if (res.status === 200 && ct.startsWith("image/")) ok++;
      else failures.push(`${res.status} ${ct} ${ms}ms ${u.slice(0, 60)}`);
    } catch (e) {
      failures.push(`EXC ${e.message}`);
    }
  }
  summary.push({ portal, total: urls.length, ok });
  console.log(`\n[${portal}] ${ok}/${urls.length} OK`);
  for (const f of failures) console.log("   ✗ " + f);
}

console.log("\n=== RESUMEN ===");
for (const s of summary) {
  console.log(`${s.portal.padEnd(12)} ${s.ok}/${s.total} ${s.ok === s.total ? "OK" : "FALLA"}`);
}
