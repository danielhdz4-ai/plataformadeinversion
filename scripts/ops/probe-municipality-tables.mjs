// Reconstruye el CP de los anuncios sin CP usando el centro del municipio.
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
const H = { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json" };

const TABLES = ["municipalities", "spain_municipalities", "geo_municipalities", "cities"];
for (const t of TABLES) {
  const r = await fetch(`${url}/rest/v1/${t}?select=*&limit=1`, { headers: H });
  console.log(t, r.status);
}

// Municipios presentes en anuncios sin CP
const r = await fetch(
  `${url}/rest/v1/listings?select=city&status=eq.active&operation=eq.sale&postal_code=is.null&limit=5000`,
  { headers: H }
);
const rows = await r.json();
const cities = {};
for (const x of rows) if (x.city) cities[x.city] = (cities[x.city] ?? 0) + 1;
const top = Object.entries(cities)
  .sort((a, b) => b[1] - a[1])
  .slice(0, 12);
console.log("municipios sin CP (top):", top);
