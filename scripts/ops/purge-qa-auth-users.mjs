/**
 * Elimina cuentas Auth de probes/QA (@radarinversion.com, patrones de scripts).
 *   node --env-file=.env.local scripts/ops/purge-qa-auth-users.mjs
 *   node --env-file=.env.local scripts/ops/purge-qa-auth-users.mjs --dry-run
 */
import { createClient } from "@supabase/supabase-js";

const dryRun = process.argv.includes("--dry-run");

const KEEP_AT_RADAR_DOMAIN = new Set(
  [
    "info@radarinversion.com",
    "map-warm@radarinversion.com",
    "alertas@radarinversion.com",
    "admin@radarinversion.com",
  ].map((e) => e.toLowerCase())
);

const KEEP_EMAILS = new Set(
  ["admin.radarinversion@gmail.com", "danielhernandezhv3@gmail.com", "admin.nuevahabitat@gmail.com"].map((e) =>
    e.toLowerCase()
  )
);

function isQaAuthEmail(email) {
  const e = (email ?? "").trim().toLowerCase();
  if (!e || KEEP_EMAILS.has(e)) return false;
  if (e.endsWith("@radarinversion.com")) return !KEEP_AT_RADAR_DOMAIN.has(e);
  const local = e.split("@")[0] ?? "";
  return /^(cursor-qa|smoke\+|beta-gate-|beta-\d)/i.test(local);
}

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error("Faltan NEXT_PUBLIC_SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY");
  process.exit(1);
}

const admin = createClient(url, key, { auth: { persistSession: false } });

async function listEmails() {
  const { data, error } = await admin.rpc("admin_auth_users_snapshot");
  if (!error && data?.length) {
    return data.map((r) => ({ id: r.user_id, email: r.email }));
  }

  const out = [];
  let page = 1;
  const perPage = 25;
  for (;;) {
    const { data: lu, error: luErr } = await admin.auth.admin.listUsers({ page, perPage });
    if (luErr) throw new Error(luErr.message);
    for (const u of lu.users ?? []) {
      out.push({ id: u.id, email: u.email });
    }
    if ((lu.users ?? []).length < perPage) break;
    page += 1;
  }
  return out;
}

const users = await listEmails();
const targets = users.filter((u) => isQaAuthEmail(u.email));

console.log(`Total auth: ${users.length} · QA/bots: ${targets.length}${dryRun ? " (dry-run)" : ""}`);
for (const t of targets) {
  console.log(dryRun ? "would delete" : "delete", t.email, t.id);
  if (!dryRun) {
    const { error } = await admin.auth.admin.deleteUser(t.id);
    if (error) console.error("  FAIL", error.message);
  }
}

if (targets.length === 0) process.exit(0);
process.exit(dryRun ? 0 : 0);