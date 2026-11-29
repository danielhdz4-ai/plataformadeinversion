// Genera SQL que asigna CP a anuncios sin CP por municipio (centroide por mediana).
// Uso: node scripts/ops/build-cp-backfill-sql.mjs > supabase/scripts/backfill-cp-by-city.sql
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

const r = await fetch(
  `${url}/rest/v1/rpc/city_postal_centroids`.replace("/rpc/city_postal_centroids", "/rpc/city_cp_median"),
  { method: "POST", headers: H, body: "{}" }
);
console.error("rpc", r.status, (await r.text()).slice(0, 200));
