/**
 * Dispara GitHub repository_dispatch para subir Stripe a Vercel (usa VERCEL_TOKEN del repo).
 * Lee claves desde apps/web/.env.local. Requiere PAT con permiso contents/write.
 *
 * Uso: node scripts/ops/sync-stripe-vercel-dispatch.mjs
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
  for (const line of readFileSync(path, "utf8").split(/\r?\n/)) {
    const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
    if (!m) continue;
    let v = m[2].trim().replace(/^["']|["']$/g, "");
    if (v && !v.startsWith("#")) out[m[1]] = v;
  }
  return out;
}

const env = { ...loadEnv(join(root, ".env.local")), ...loadEnv(join(web, ".env.local")) };
const pk = env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY;
const sk = env.STRIPE_SECRET_KEY;
const wh = env.STRIPE_WEBHOOK_SECRET;

if (!pk || !sk) {
  console.error("Faltan claves Stripe en apps/web/.env.local");
  process.exit(1);
}

let token = readGithubToken();
if (!token) {
  token = spawnSync("gh", ["auth", "token"], { encoding: "utf8" }).stdout?.trim();
}
if (!token) {
  console.error("Sin GH_TOKEN");
  process.exit(1);
}

const vercelToken = env.VERCEL_TOKEN;
const payload = {
  event_type: "sync-stripe-vercel",
  client_payload: {
    stripe_publishable_key: pk,
    stripe_secret_key: sk,
    ...(wh ? { stripe_webhook_secret: wh } : {}),
    ...(vercelToken ? { vercel_token: vercelToken } : {}),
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
console.log(JSON.stringify({ status: r.status, body: text.slice(0, 200) }));
if (r.status !== 204) process.exit(1);
console.log("dispatch ok — revisa Actions → Sync Stripe env to Vercel");