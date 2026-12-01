/**
 * Activa Starter o Plus para un usuario por email (pruebas / soporte).
 * Uso: node --env-file=apps/web/.env.local scripts/ops/grant-plan.mjs <email> [plus|starter]
 */
import { readFileSync } from "node:fs";

for (const path of ["/tmp/vercel-prod.env", "apps/web/.env.local", ".env.local"]) {
  try {
    for (const line of readFileSync(path, "utf8").split(/\r?\n/)) {
      if (!line.includes("=") || line.trim().startsWith("#")) continue;
      const i = line.indexOf("=");
      const k = line.slice(0, i).trim();
      if (!process.env[k]) process.env[k] = line.slice(i + 1).trim();
    }
    if (process.env.SUPABASE_ACCESS_TOKEN) break;
  } catch {}
}

const email = process.argv[2]?.trim().toLowerCase();
const plan = (process.argv[3] ?? "plus").toLowerCase();
if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
  console.error("Uso: grant-plan.mjs <email> [plus|starter]");
  process.exit(1);
}
if (plan !== "plus" && plan !== "starter") {
  console.error("plan debe ser plus o starter");
  process.exit(1);
}

const token = process.env.SUPABASE_ACCESS_TOKEN?.trim();
const projectRef =
  process.env.SUPABASE_PROJECT_REF?.trim() ??
  (process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").match(/https:\/\/([a-z0-9]+)\.supabase\.co/)?.[1];

if (!token || !projectRef) {
  console.error("Falta SUPABASE_ACCESS_TOKEN o project ref");
  process.exit(2);
}

const sql = `
do $$
declare
  uid uuid;
begin
  select id into uid from auth.users where lower(email) = lower('${email.replace(/'/g, "''")}');
  if uid is null then
    raise exception 'Usuario no encontrado: ${email.replace(/'/g, "''")}';
  end if;
  insert into public.subscriptions (user_id, plan, status, provider, cancel_at_period_end)
  values (uid, '${plan}', 'active', 'manual_grant', false)
  on conflict (user_id) do update set
    plan = excluded.plan,
    status = 'active',
    provider = 'manual_grant',
    cancel_at_period_end = false,
    updated_at = now();
end $$;
`;

const res = await fetch(`https://api.supabase.com/v1/projects/${projectRef}/database/query`, {
  method: "POST",
  headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
  body: JSON.stringify({ query: sql }),
});

const body = await res.text();
if (!res.ok) {
  console.error(body.slice(0, 500));
  process.exit(1);
}
console.log(JSON.stringify({ ok: true, email, plan, projectRef }));