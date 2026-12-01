/**
 * Sube variables Stripe al proyecto Vercel "web" (API, sin CLI).
 * Requiere VERCEL_TOKEN en `.env.local` o login previo vía vercel-auth.mjs.
 *
 * Uso: node scripts/ops/vercel-env-stripe-api.mjs
 */
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { addVercelAuth } from "./vercel-auth.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "../..");
const web = join(root, "apps/web");
const TEAM = "team_rHcVB3GSmR2jYuRDbivWbbHu";
const PROJECT = "prj_xdn7VWISpdrnwhWZmkACtk7nwFwe";

const KEYS = [
  "NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY",
  "STRIPE_SECRET_KEY",
  "STRIPE_WEBHOOK_SECRET",
  "STRIPE_PRICE_STARTER",
  "STRIPE_PRICE_PLUS",
];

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

const env = { ...loadEnv(join(root, ".env.local")), ...loadEnv(join(web, ".env.local")) };

const headers = { "content-type": "application/json" };
try {
  addVercelAuth(headers);
} catch (e) {
  console.error(e.message);
  process.exit(1);
}

let ok = 0;
let fail = 0;
for (const key of KEYS) {
  const value = env[key];
  if (!value) {
    console.warn("omitido (vacío en local):", key);
    continue;
  }
  const type = key.startsWith("NEXT_PUBLIC_") ? "plain" : "encrypted";
  const res = await fetch(
    `https://api.vercel.com/v10/projects/${PROJECT}/env?teamId=${TEAM}&upsert=true`,
    {
      method: "POST",
      headers,
      body: JSON.stringify({
        key,
        value,
        type,
        target: ["production", "preview", "development"],
      }),
    }
  );
  const text = await res.text();
  if (res.ok) {
    ok++;
    console.log(key, "ok");
  } else {
    fail++;
    console.error(key, res.status, text.slice(0, 200));
  }
}

if (!env.STRIPE_SECRET_KEY || !env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY) {
  console.error("Faltan NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY o STRIPE_SECRET_KEY en apps/web/.env.local");
  process.exit(1);
}

console.log(JSON.stringify({ ok: fail === 0, synced: ok, failed: fail }));
process.exit(fail > 0 ? 1 : 0);