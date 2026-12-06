/**
 * Ejecuta un comando con SUPABASE_SERVICE_ROLE_KEY resuelto vía
 * Supabase Management API (SUPABASE_ACCESS_TOKEN en .env.local).
 * No escribe el JWT en disco.
 *
 * Uso: node scripts/ops/run-with-supabase-service-role.mjs node scripts/jobs/sync-official.mjs
 */
import { readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "../..");

function loadEnv(path) {
  const out = {};
  try {
    for (const line of readFileSync(path, "utf8").split(/\r?\n/)) {
      const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
      if (!m) continue;
      out[m[1]] = m[2].trim().replace(/^["']|["']$/g, "");
    }
  } catch {
    /* */
  }
  return out;
}

const cmd = process.argv.slice(2);
if (cmd.length === 0) {
  console.error("Uso: run-with-supabase-service-role.mjs <comando...>");
  process.exit(1);
}

const passthroughKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
const passthroughUrl =
  process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() ?? process.env.SUPABASE_URL?.trim();
if (passthroughKey && passthroughUrl) {
  const r = spawnSync(cmd[0], cmd.slice(1), {
    stdio: "inherit",
    env: process.env,
    cwd: root,
    shell: false,
  });
  process.exit(r.status ?? 1);
}

const env = { ...loadEnv(join(root, ".env.local")), ...loadEnv(join(root, "apps/web/.env.local")) };
const token = env.SUPABASE_ACCESS_TOKEN?.trim();
const ref = (env.SUPABASE_PROJECT_REF ?? "bwxyskymbgyaidhubhnt").trim();

if (!token) {
  console.error(
    "Falta SUPABASE_ACCESS_TOKEN en .env.local (o SUPABASE_SERVICE_ROLE_KEY en el entorno)"
  );
  process.exit(1);
}

const res = await fetch(`https://api.supabase.com/v1/projects/${ref}/api-keys`, {
  headers: { Authorization: `Bearer ${token}` },
});
const keys = await res.json();
if (!res.ok) {
  console.error("No se pudieron leer API keys Supabase", res.status);
  process.exit(1);
}
const service = Array.isArray(keys)
  ? keys.find((k) => String(k.name ?? "").toLowerCase().includes("service"))
  : null;
if (!service?.api_key) {
  console.error("Sin service_role en Management API");
  process.exit(1);
}

const childEnv = {
  ...process.env,
  NEXT_PUBLIC_SUPABASE_URL: `https://${ref}.supabase.co`,
  SUPABASE_URL: `https://${ref}.supabase.co`,
  SUPABASE_SERVICE_ROLE_KEY: service.api_key,
};

const r = spawnSync(cmd[0], cmd.slice(1), { stdio: "inherit", env: childEnv, cwd: root, shell: false });
process.exit(r.status ?? 1);