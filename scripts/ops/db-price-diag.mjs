// Busca filas con precio en rangos imposibles para ver si hay precios en céntimos.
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
async function get(path) {
  const r = await fetch(`${url}/rest/v1/${path}`, {
    headers: { apikey: key, Authorization: `Bearer ${key}`, Prefer: "count=exact" },
  });
  return { count: r.headers.get("content-range"), body: await r.json() };
}
const base = "status=eq.active&operation=eq.sale";
const lt10k = await get(`listings?select=id,price,city,postal_code,source_portal,sqm,title&${base}&price=lt.10000&limit=5`);
console.log("price<10k", lt10k.count, lt10k.body.map((r) => [r.price, r.city, r.postal_code, r.source_portal]));
const big = await get(`listings?select=id,price,city&${base}&price=gt.20000000&limit=3`);
console.log("price>20M", big.count, big.body);
const che = await get(`listings?select=id,price,city,postal_code,source_portal,sqm&${base}&is_opportunity=eq.true&price=lte.60000&order=price.asc&limit=8`);
console.log("opp<=60k", che.count, che.body);
const lastUpd = await get(`listings?select=scraped_at&${base}&order=scraped_at.desc&limit=1`);
console.log("latest", lastUpd.body);
