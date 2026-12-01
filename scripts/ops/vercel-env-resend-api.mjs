/**
 * Sube Resend/email env al proyecto Vercel "web" vía API (sin CLI).
 * Token: VERCEL_TOKEN en entorno o `apps/web/.env.local` / `.env.local`.
 *
 * Uso: node scripts/ops/vercel-env-resend-api.mjs
 */
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { addVercelAuth } from "./vercel-auth.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "../..");
const web = join(root, "apps/web");
const TEAM = "team_rHcVB3GSmR2jYuRDbivWbbHu";
const PROJECT = "prj_xdn7VWISpdrnwhWZmkACtk7nwFwe";

const KEYS = ["RESEND_API_KEY", "EMAIL_FROM", "CONTACT_TO_EMAIL", "OPS_ALERT_EMAIL"];

function loadEnv(path) {
  const out = {};
  try {
    for (const line of readFileSync(path, "utf8").split(/\r?\n/)) {
      const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
      if (!m) continue;
      let v = m[2].trim().replace(/^["']|["']$/g, "");
      out[m[1]] = v;
    }
  } catch {
    /* */
  }
  return out;
}

const env = { ...loadEnv(join(root, ".env.local")), ...loadEnv(join(web, ".env.local")) };

const headers = { "content-type": "application/json" };
addVercelAuth(headers);

let ok = 0;
let fail = 0;
for (const key of KEYS) {
  const value = env[key];
  if (!value) {
    console.error("falta local:", key);
    fail++;
    continue;
  }
  const type = key === "RESEND_API_KEY" ? "encrypted" : "plain";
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

console.log(JSON.stringify({ ok: fail === 0, synced: ok, failed: fail }));
process.exit(fail > 0 ? 1 : 0);