/**
 * Escribe PLUS_COOKIE en .env.local para verify-prod-gate (sesión real con scans).
 * Usa magic link vía service role (sin pegar JWT en el chat).
 *
 *   node --env-file=.env.local scripts/ops/persist-gate-plus-cookie.mjs [email]
 *
 * Por defecto: usuario con scans en prod (danielhernandezhv3@gmail.com).
 */
import { createClient } from "@supabase/supabase-js";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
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
const defaultEmail = "danielhernandezhv3@gmail.com";
const email = (process.argv[2] ?? process.env.GATE_PLUS_EMAIL ?? defaultEmail).trim();

if (!url || !anonKey || !svc) {
  console.error("Faltan NEXT_PUBLIC_SUPABASE_URL / ANON_KEY / SERVICE_ROLE_KEY");
  process.exit(2);
}

const admin = createClient(url, svc, { auth: { persistSession: false, autoRefreshToken: false } });

let user = null;
for (let page = 1; page <= 30; page++) {
  const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 200 });
  if (error) throw error;
  user = data.users.find((u) => u.email?.toLowerCase() === email.toLowerCase());
  if (user) break;
  if ((data.users?.length ?? 0) < 200) break;
}
if (!user) {
  console.error("Usuario no encontrado:", email);
  process.exit(2);
}

await admin.from("subscriptions").upsert(
  { user_id: user.id, plan: "plus", status: "active", provider: "gate_cookie" },
  { onConflict: "user_id" }
);

const { data: link, error: le } = await admin.auth.admin.generateLink({
  type: "magiclink",
  email: user.email,
});
if (le || !link?.properties?.hashed_token) {
  console.error("generateLink:", le?.message ?? "sin token");
  process.exit(2);
}

const anon = createClient(url, anonKey, { auth: { persistSession: false, autoRefreshToken: false } });
const { data: si, error: se } = await anon.auth.verifyOtp({
  type: "magiclink",
  token_hash: link.properties.hashed_token,
});
if (se || !si?.session) {
  console.error("verifyOtp:", se?.message);
  process.exit(2);
}

const ref = new URL(url).hostname.split(".")[0];
const cookie = `sb-${ref}-auth-token=base64-${Buffer.from(JSON.stringify(si.session), "utf8").toString("base64url")}`;

const envPath = join(repoRoot, ".env.local");
let text = existsSync(envPath) ? readFileSync(envPath, "utf8") : "";
text = text.replace(/^PLUS_COOKIE=.*\r?\n/m, "");
if (text.length && !text.endsWith("\n")) text += "\n";
text += `PLUS_COOKIE=${cookie}\n`;
writeFileSync(envPath, text);

const site = (process.env.SITE_URL ?? "https://radarinversion.com").replace(/\/$/, "");
const scans = await fetch(`${site}/api/scans`, { headers: { cookie } });
const sj = await scans.json().catch(() => ({}));
const n = Array.isArray(sj.items) ? sj.items.length : 0;
console.log(`PLUS_COOKIE actualizado en .env.local · ${email} · scans visibles: ${n}`);