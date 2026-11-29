// Comprueba si hay un camino para aplicar DDL sin PAT de Supabase:
//   - tablas/RPC que existen realmente
//   - si la Postgres connection string está en .env.local
//   - si algún script local puede ejecutar SQL
import { readFileSync, existsSync, readdirSync } from "node:fs";

const env = Object.fromEntries(
  readFileSync("apps/web/.env.local", "utf8")
    .split(/\r?\n/)
    .filter((l) => l.includes("=") && !l.trim().startsWith("#"))
    .map((l) => {
      const i = l.indexOf("=");
      return [l.slice(0, i).trim(), l.slice(i + 1).trim()];
    })
);

const interestingKeys = Object.keys(env).filter((k) =>
  /DATABASE|POSTGRES|CONNECTION|DB_URL|ACCESS_TOKEN|SERVICE|ANON/i.test(k)
);
console.log("keys con potencial DDL:", interestingKeys.join(", ") || "(ninguna)");

for (const k of ["DATABASE_URL", "POSTGRES_URL", "SUPABASE_DB_URL", "DIRECT_URL"]) {
  if (env[k]) console.log(k, "presente →", env[k].replace(/:[^:@/]+@/, ":***@").slice(0, 60));
}

const url = env.NEXT_PUBLIC_SUPABASE_URL;
const key = env.SUPABASE_SERVICE_ROLE_KEY;
const H = { apikey: key, Authorization: `Bearer ${key}` };

const targets = [
  "rent_benchmarks",
  "official_market_stats",
  "coverage_regions",
  "scan_results",
  "saved_deals",
];
for (const t of targets) {
  const r = await fetch(`${url}/rest/v1/${t}?select=*&limit=1`, { headers: H });
  console.log("tabla", t, r.status);
}

const rpcs = ["rent_comparables_near", "patch_listing_geom", "seed_rent_comparable"];
for (const fn of rpcs) {
  const r = await fetch(`${url}/rest/v1/rpc/${fn}`, {
    method: "POST",
    headers: { ...H, "Content-Type": "application/json" },
    body: JSON.stringify({}),
  });
  const body = await r.text();
  const missing = body.includes("PGRST202");
  console.log("rpc", fn, r.status, missing ? "NO EXISTE" : "existe");
}

const roots = ["scripts", "apps/web/scripts", "supabase"];
for (const root of roots) {
  if (!existsSync(root)) continue;
  const hits = readdirSync(root, { recursive: true })
    .map(String)
    .filter((f) => /(exec|migrat|apply).*sql|db-.*\.mjs$|push.*sql/i.test(f));
  if (hits.length) console.log("candidatos SQL en", root, "→", hits.slice(0, 6).join(", "));
}
