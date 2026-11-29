// Inventario por portal/provincia y cobertura de datos clave (diagnóstico).
import { readFileSync } from "node:fs";

const env = Object.fromEntries(
  readFileSync("apps/web/.env.local", "utf8")
    .split(/\r?\n/)
    .filter((l) => l.includes("=") && !l.trim().startsWith("#"))
    .map((l) => {
      const i = l.indexOf("=");
      return [l.slice(0, i).trim(), l.slice(i + 1).trim()];
    })
);
const url = env.NEXT_PUBLIC_SUPABASE_URL;
const key = env.SUPABASE_SERVICE_ROLE_KEY;

async function rpc(name, body = {}) {
  const r = await fetch(`${url}/rest/v1/rpc/${name}`, {
    method: "POST",
    headers: { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  return { status: r.status, json: await r.json() };
}

async function get(path) {
  const r = await fetch(`${url}/rest/v1/${path}`, {
    headers: { apikey: key, Authorization: `Bearer ${key}`, Prefer: "count=exact" },
  });
  return { count: r.headers.get("content-range"), body: await r.json() };
}

// Conteos por portal (activos de venta).
const portals = ["fotocasa", "pisos_com", "kelify", "habitaclia", "hipoges", "solvia", "idealista"];
const base = "status=eq.active&operation=eq.sale";
for (const p of portals) {
  const r = await get(`listings?select=id&${base}&source_portal=eq.${p}&limit=1`);
  const opp = await get(`listings?select=id&${base}&source_portal=eq.${p}&is_opportunity=eq.true&limit=1`);
  console.log(p.padEnd(12), "total", r.count?.split("/")[1], "opps", opp.count?.split("/")[1]);
}
const nocp = await get(`listings?select=id&${base}&postal_code=is.null&limit=1`);
const nosqm = await get(`listings?select=id&${base}&sqm=is.null&limit=1`);
const withRent = await get(
  `listings?select=id,listing_investment!inner(rent_est)&status=eq.active&operation=eq.sale&listing_investment.rent_est=not.is.null&limit=1`
);
const recent = await get(
  `listings?select=id&${base}&scraped_at=gte.${new Date(Date.now() - 86400000).toISOString()}&limit=1`
);
console.log({ sinCP: nocp.count, sinSqm: nosqm.count, conRent: withRent.count, ultimas24h: recent.count });

// Provincias con inventario
const sample = await get(`listings?select=postal_code&${base}&postal_code=not.is.null&limit=5000`);
const provs = new Set(sample.body.map((r) => r.postal_code.slice(0, 2)));
console.log("provincias con inventario:", provs.size, [...provs].sort().join(","));
