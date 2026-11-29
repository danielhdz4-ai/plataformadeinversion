/**
 * Crea una función RPC temporal para aplicar SQL desde PostgREST (sin token de management).
 *
 * Paso 1 (una vez por proyecto): pegar en Supabase → SQL Editor:
 *
 *   create or replace function public.exec_sql_tmp(sql_text text)
 *   returns void language plpgsql security definer set search_path = public as $$
 *   begin execute sql_text; end; $$;
 *   revoke all on function public.exec_sql_tmp(text) from anon, authenticated;
 *
 * Paso 2: node --env-file=apps/web/.env.local scripts/ops/apply-sql-via-rpc.mjs archivo.sql
 */
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { createClient } = require("../../apps/web/node_modules/@supabase/supabase-js");

const envFile = process.env.ENV_FILE ?? "apps/web/.env.local";
for (const line of readFileSync(envFile, "utf8").split(/\r?\n/)) {
  if (!line.includes("=") || line.trim().startsWith("#")) continue;
  const i = line.indexOf("=");
  if (!process.env[line.slice(0, i).trim()]) process.env[line.slice(0, i).trim()] = line.slice(i + 1).trim();
}

const file = process.argv[2];
if (!file) {
  console.error("Uso: apply-sql-via-rpc.mjs <archivo.sql>");
  process.exit(1);
}
const sql = readFileSync(file, "utf8");
const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);

const { error } = await db.rpc("exec_sql_tmp", { sql_text: sql });
if (error) {
  console.error("ERROR:", error.message, error.details ?? "", error.hint ?? "");
  process.exit(1);
}
console.log("SQL aplicado en remoto:", file);
