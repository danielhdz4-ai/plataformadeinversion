/**
 * Crea (idempotente) la función SQL `exec_sql_maintenance` que usa
 * /api/ops/sql para aplicar migraciones sin token de Supabase.
 * Solo accesible con service_role.
 */
import fs from "node:fs";

const env = fs
  .readFileSync(".env.local", "utf8")
  .split(/\r?\n/)
  .reduce((a, l) => {
    const i = l.indexOf("=");
    if (i > 0) a[l.slice(0, i).trim()] = l.slice(i + 1).trim().replace(/^['"]|['"]$/g, "");
    return a;
  }, {});

const fn = `
create or replace function public.exec_sql_maintenance(p_sql text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  execute p_sql;
end;
$$;

revoke all on function public.exec_sql_maintenance(text) from public, anon, authenticated;
grant execute on function public.exec_sql_maintenance(text) to service_role;
`;

const r = await fetch(`${env.NEXT_PUBLIC_SUPABASE_URL}/rest/v1/rpc/exec_sql_maintenance`, {
  method: "POST",
  headers: {
    apikey: env.SUPABASE_SERVICE_ROLE_KEY,
    authorization: "Bearer " + env.SUPABASE_SERVICE_ROLE_KEY,
    "content-type": "application/json",
  },
  body: JSON.stringify({ p_sql: fn }),
});

const text = await r.text();
console.log(r.status, text.slice(0, 300));
