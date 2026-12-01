/**
 * Sube Stripe a Vercel con CLI (requiere `vercel whoami` → danielhdz4-ai).
 * Uso: node scripts/ops/vercel-env-stripe-cli.mjs
 */
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";

const root = join(dirname(fileURLToPath(import.meta.url)), "../..");
const web = join(root, "apps/web");
const scope = process.env.VERCEL_SCOPE ?? "danielhdz4-ais-projects";

const KEYS = ["NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY", "STRIPE_SECRET_KEY", "STRIPE_WEBHOOK_SECRET"];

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

const who = spawnSync("npx", ["vercel@latest", "whoami", "--scope", scope], {
  cwd: web,
  encoding: "utf8",
  shell: false,
});
const whoOut = `${who.stdout ?? ""}${who.stderr ?? ""}`;
if (who.status !== 0 || /logged out/i.test(whoOut)) {
  console.error("No hay sesión Vercel. Ejecuta `vercel login` como danielhdz4-ai.");
  process.exit(1);
}
console.log("whoami:", whoOut.trim());

spawnSync(
  "npx",
  ["vercel@latest", "link", "--project", "web", "--scope", scope, "--yes"],
  { cwd: web, encoding: "utf8", stdio: "inherit" }
);

let fail = 0;
for (const key of KEYS) {
  const val = env[key];
  if (!val) {
    console.warn("omitido:", key);
    continue;
  }
  const isPublic = key.startsWith("NEXT_PUBLIC_");
  for (const target of ["production", "preview", "development"]) {
    const args = [
      "vercel@latest",
      "env",
      "add",
      key,
      target,
      "--scope",
      scope,
      "--yes",
      "--force",
      "--value",
      val,
    ];
    // Plain en Vercel (misma regla que JWT Supabase); sensitive puede romper runtime.
    if (!isPublic) args.push("--type", "plain");
    const r = spawnSync("npx", args, { cwd: web, encoding: "utf8", shell: false });
    const out = `${r.stdout ?? ""}${r.stderr ?? ""}`.trim();
    if (r.status === 0 || /already exists|Overrode|Saving|Updated/i.test(out)) {
      console.log(key, target, "ok");
    } else {
      fail++;
      console.error(key, target, out.slice(0, 300) || `exit ${r.status}`);
    }
  }
}

if (!env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY || !env.STRIPE_SECRET_KEY) {
  process.exit(1);
}
process.exit(fail > 0 ? 1 : 0);