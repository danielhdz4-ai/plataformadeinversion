// Consulta rápida al catálogo para diagnóstico (no imprime secretos).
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
  const count = r.headers.get("content-range");
  const body = await r.json();
  return { count, body };
}

const { count: total } = await get("listings?select=id&limit=1");
const { count: active } = await get("listings?select=id&status=eq.active&limit=1");
const { count: sale } = await get("listings?select=id&status=eq.active&operation=eq.sale&limit=1");
const { count: opp } = await get("listings?select=id&status=eq.active&operation=eq.sale&is_opportunity=eq.true&limit=1");
const { count: fresh } = await get(
  `listings?select=id&status=eq.active&operation=eq.sale&is_opportunity=eq.true&scraped_at=gte.${new Date(Date.now() - 120 * 86400000).toISOString()}&limit=1`
);
const { body: sample } = await get(
  "listings?select=id,city,postal_code,price,source_portal,is_opportunity,scraped_at,status&status=eq.active&operation=eq.sale&order=scraped_at.desc&limit=5"
);
console.log({ total, active, sale, opp, fresh120d: fresh });
console.log(sample);
