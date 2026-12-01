/**
 * Dispara GitHub repository_dispatch para aplicar SMTP Resend en Supabase Auth.
 * Lee RESEND, EMAIL_FROM y SUPABASE_ACCESS_TOKEN desde .env.local (preferido: token solo en GitHub Secret, no en payload).
 *
 * Uso: node scripts/ops/sync-supabase-auth-smtp-dispatch.mjs
 */
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import { readGithubToken } from "./lib/github-remote.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "../..");
const web = join(root, "apps/web");

function loadEnv(path) {
  const out = {};
  try {
    for (const line of readFileSync(path, "utf8").split(/\r?\n/)) {
      const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
      if (!m) continue;
      let v = m[2].trim().replace(/^["']|["']$/g, "");
      if (v && !v.startsWith("#")) out[m[1]] = v;
    }
  } catch {
    /* */
  }
  return out;
}

const fileEnv = { ...loadEnv(join(root, ".env.local")), ...loadEnv(join(web, ".env.local")) };
const env = { ...fileEnv, ...process.env };

const resend = env.RESEND_API_KEY?.trim();
const emailFrom = env.EMAIL_FROM?.trim();
const supabaseToken = env.SUPABASE_ACCESS_TOKEN?.trim();
const siteUrl = (env.NEXT_PUBLIC_SITE_URL ?? "https://radarinversion.com").trim();

if (!resend) {
  console.error(JSON.stringify({ ok: false, error: "Falta RESEND_API_KEY en .env.local" }));
  process.exit(1);
}

let token = readGithubToken();
if (!token) {
  token = spawnSync("gh", ["auth", "token"], { encoding: "utf8" }).stdout?.trim();
}
if (!token) {
  console.error(JSON.stringify({ ok: false, error: "Sin token GitHub para repository_dispatch" }));
  process.exit(1);
}

const payload = {
  event_type: "sync-supabase-auth-smtp",
  client_payload: {
    resend_api_key: resend,
    ...(emailFrom ? { email_from: emailFrom } : {}),
    ...(supabaseToken ? { supabase_access_token: supabaseToken } : {}),
    site_url: siteUrl,
    project_ref: (env.SUPABASE_PROJECT_REF ?? "bwxyskymbgyaidhubhnt").trim(),
  },
};

const r = await fetch("https://api.github.com/repos/danielhdz4-ai/plataformadeinversion/dispatches", {
  method: "POST",
  headers: {
    authorization: `Bearer ${token}`,
    accept: "application/vnd.github+json",
    "content-type": "application/json",
  },
  body: JSON.stringify(payload),
});
const text = await r.text();
console.log(
  JSON.stringify({
    ok: r.status === 204,
    status: r.status,
    usedSupabaseTokenInPayload: Boolean(supabaseToken),
    body: text.slice(0, 200),
  }),
);
if (r.status !== 204) process.exit(1);
console.log("dispatch ok — Actions → Sync Supabase Auth SMTP (Resend)");