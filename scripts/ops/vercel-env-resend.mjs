/**
 * Sube variables Resend desde apps/web/.env.local (y .env.local raíz) a Vercel.
 * Proyecto canónico: danielhdz4-ais-projects · requiere `vercel login` como danielhdz4-ai.
 *
 * Uso: node scripts/ops/vercel-env-resend.mjs
 */
import { readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "../..");
const web = join(root, "apps/web");
const scope = process.env.VERCEL_SCOPE ?? "danielhdz4-ais-projects";

const KEYS = [
  "RESEND_API_KEY",
  "EMAIL_FROM",
  "CONTACT_TO_EMAIL",
  "OPS_ALERT_EMAIL",
  "NEXT_PUBLIC_CONTACT_EMAIL",
];

function loadEnv(path) {
  const out = {};
  try {
    for (const line of readFileSync(path, "utf8").split(/\r?\n/)) {
      const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
      if (!m) continue;
      let v = m[2].trim();
      if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) {
        v = v.slice(1, -1);
      }
      out[m[1]] = v;
    }
  } catch {
    /* skip */
  }
  return out;
}

const env = { ...loadEnv(join(root, ".env.local")), ...loadEnv(join(web, ".env.local")) };

let ok = 0;
let fail = 0;
for (const key of KEYS) {
  const val = env[key];
  if (!val) {
    console.error("falta en local:", key);
    fail++;
    continue;
  }
  const sensitive = /--sensitive|KEY/i.test(key);
  for (const target of ["production", "preview", "development"]) {
    const args = [
      "vercel",
      "env",
      "add",
      key,
      target,
      "--scope",
      scope,
      "--force",
      "--yes",
    ];
    if (sensitive) args.push("--sensitive");
    const r = spawnSync("npx", args, {
      cwd: web,
      input: val,
      stdio: ["pipe", "pipe", "pipe"],
      encoding: "utf8",
    });
    const out = `${r.stdout ?? ""}${r.stderr ?? ""}`.trim();
    if (r.status === 0 || /already exists|Overrode|Saving/i.test(out)) {
      ok++;
      console.log(key, target, "ok");
    } else {
      fail++;
      console.error(key, target, out.slice(0, 240) || `exit ${r.status}`);
    }
  }
}

if (!env.RESEND_API_KEY) {
  process.exit(1);
}
console.log(JSON.stringify({ ok: fail === 0, synced: ok, failed: fail, scope }));
process.exit(fail > 0 ? 1 : 0);