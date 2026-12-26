/**
 * Emite en stdout la cabecera Cookie de una sesión Plus efímera (QA).
 * Uso: $env:PLUS_COOKIE = (node --env-file=.env.local scripts/ops/mint-plus-verify-cookie.mjs)
 */
import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), "../..");
for (const f of [".env.local", "apps/web/.env.local"]) {
  try {
    for (const line of readFileSync(join(repoRoot, f), "utf8").split(/\r?\n/)) {
      const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
      if (m && !process.env[m[1]]) process.env[m[1]] = m[2].trim().replace(/^["']|["']$/g, "");
    }
  } catch {
    /* */
  }
}

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const svc = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !anonKey || !svc) {
  console.error("Faltan credenciales Supabase");
  process.exit(2);
}

const admin = createClient(url, svc, { auth: { persistSession: false, autoRefreshToken: false } });
const email = `gate-plus-${Date.now()}@radarinversion.com`;
const password = `Gate!${Date.now().toString(36)}9Aa`;
const { data: created, error: ce } = await admin.auth.admin.createUser({
  email,
  password,
  email_confirm: true,
});
if (ce || !created?.user) {
  console.error(ce?.message ?? "createUser");
  process.exit(2);
}
await admin.from("subscriptions").upsert(
  { user_id: created.user.id, plan: "plus", status: "active", provider: "verify_gate" },
  { onConflict: "user_id" }
);

const anon = createClient(url, anonKey, { auth: { persistSession: false, autoRefreshToken: false } });
const { data: si, error: se } = await anon.auth.signInWithPassword({ email, password });
if (se || !si?.session) {
  console.error(se?.message ?? "signIn");
  process.exit(2);
}
const ref = new URL(url).hostname.split(".")[0];
const cookie = `sb-${ref}-auth-token=base64-${Buffer.from(JSON.stringify(si.session), "utf8").toString("base64url")}`;
process.stdout.write(cookie);