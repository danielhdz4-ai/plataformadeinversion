/**
 * Envía correo de bienvenida vía apps/web (plantilla de marca).
 * Uso: node scripts/ops/send-welcome-once.mjs email@example.com
 * Requiere SUPABASE_SERVICE_ROLE_KEY (p. ej. vercel env pull → /tmp/vercel-prod.env).
 */
import { readFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";

const root = join(dirname(fileURLToPath(import.meta.url)), "../..");
const email = process.argv[2]?.trim();
if (!email) {
  console.error("uso: node scripts/ops/send-welcome-once.mjs email");
  process.exit(1);
}

function load(path) {
  const out = {};
  if (!existsSync(path)) return out;
  for (const line of readFileSync(path, "utf8").split(/\r?\n/)) {
    const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
    if (!m) continue;
    let v = m[2].trim();
    if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) {
      v = v.slice(1, -1);
    }
    out[m[1]] = v;
  }
  return out;
}

const env = {
  ...load(join(root, ".env.local")),
  ...load(join(root, "apps/web/.env.local")),
  ...load("/tmp/vercel-prod.env"),
  ...process.env,
};

const code = `
import { createClient } from "@supabase/supabase-js";
import { sendAccountWelcomeOnce } from "./lib/email/account-welcome.ts";

void (async () => {
  const email = ${JSON.stringify(email)};
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    console.error(JSON.stringify({ ok: false, error: "missing_supabase_env" }));
    process.exit(1);
  }
  const admin = createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } });
  const { data: list, error } = await admin.auth.admin.listUsers({ page: 1, perPage: 500 });
  if (error) {
    console.error(JSON.stringify({ ok: false, error: error.message }));
    process.exit(1);
  }
  const user = list.users.find((u) => u.email?.toLowerCase() === email.toLowerCase());
  if (!user) {
    console.error(JSON.stringify({ ok: false, error: "user_not_found" }));
    process.exit(1);
  }
  const result = await sendAccountWelcomeOnce(user.id);
  console.log(JSON.stringify({ ok: true, email, ...result }));
})();
`;

const run = spawnSync("pnpm", ["dlx", "tsx", "-e", code], {
  cwd: join(root, "apps/web"),
  env: { ...process.env, ...env },
  encoding: "utf8",
});
const out = (run.stdout || "") + (run.stderr || "");
process.stdout.write(out);
process.exit(run.status ?? 1);