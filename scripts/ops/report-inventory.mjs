// Estado del inventario tras la ingesta nacional.
import { readFileSync } from "node:fs";

const raw = readFileSync("apps/web/.env.local", "utf8");
const env = Object.fromEntries(
  raw
    .split(/\r?\n/)
    .filter((l) => l.includes("=") && !l.trim().startsWith("#"))
    .map((l) => {
      const i = l.indexOf("=");
      return [l.slice(0, i).trim(), l.slice(i + 1).trim()];
    })
);
const H = { apikey: env.SUPABASE_SERVICE_ROLE_KEY, Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}` };
const base = env.NEXT_PUBLIC_SUPABASE_URL;

async function count(qs) {
  const r = await fetch(`${base}/rest/v1/listings?select=count&${qs}`, { headers: { ...H, Prefer: "count=exact" } });
  return Number((r.headers.get("content-range") ?? "").split("/")[1] ?? 0);
}

const fresh = new Date(Date.now() - 14 * 86400000).toISOString();
const total = await count("status=eq.active");
const sale = await count("status=eq.active&operation=eq.sale");
const withPhoto = await count("status=eq.active&thumbnail_url=not.is.null");
const freshSale = await count(`status=eq.active&operation=eq.sale&scraped_at=gte.${fresh}`);
const oppFresh = await count(`status=eq.active&operation=eq.sale&is_opportunity=eq.true&scraped_at=gte.${fresh}`);

console.log(`activos totales    ${total.toLocaleString("es-ES")}`);
console.log(`venta              ${sale.toLocaleString("es-ES")}`);
console.log(`venta fresca (14d) ${freshSale.toLocaleString("es-ES")}`);
console.log(`con foto           ${withPhoto.toLocaleString("es-ES")} (${((withPhoto / total) * 100).toFixed(1)}%)`);
console.log(`oportunidades      ${oppFresh.toLocaleString("es-ES")}`);

for (const portal of ["hipoges", "solvia", "fotocasa", "pisos_com", "kelify", "habitaclia", "idealista"]) {
  const n = await count(`status=eq.active&source_portal=eq.${portal}`);
  if (n) console.log(`  ${portal.padEnd(12)} ${n.toLocaleString("es-ES")}`);
}
