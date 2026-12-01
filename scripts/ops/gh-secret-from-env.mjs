/**
 * Sube un secret a GitHub Actions desde .env.local (requiere PAT con admin:secrets).
 * Uso: node scripts/ops/gh-secret-from-env.mjs SUPABASE_ACCESS_TOKEN
 */
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import { readGithubToken, resolveGithubRepo } from "./lib/github-remote.mjs";

const name = process.argv[2]?.trim();
if (!name) {
  console.error("Uso: node scripts/ops/gh-secret-from-env.mjs SECRET_NAME");
  process.exit(1);
}

const root = join(dirname(fileURLToPath(import.meta.url)), "../..");
function load(path) {
  const out = {};
  try {
    for (const line of readFileSync(path, "utf8").split(/\r?\n/)) {
      const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
      if (!m) continue;
      out[m[1]] = m[2].trim().replace(/^["']|["']$/g, "");
    }
  } catch {
    /* */
  }
  return out;
}

const env = { ...load(join(root, ".env.local")), ...load(join(root, "apps/web/.env.local")) };
const value = env[name]?.trim();
if (!value) {
  console.error(JSON.stringify({ ok: false, error: `Falta ${name} en .env.local` }));
  process.exit(1);
}

const token = readGithubToken() || spawnSync("gh", ["auth", "token", "--user", "danielhdz4-ai"], { encoding: "utf8" }).stdout?.trim();
if (!token) {
  console.error(JSON.stringify({ ok: false, error: "Sin PAT con permiso para secrets" }));
  process.exit(1);
}

const repo = resolveGithubRepo();
const r = spawnSync("gh", ["secret", "set", name, "-R", repo, "--body", value], {
  encoding: "utf8",
  env: { ...process.env, GH_TOKEN: token, GITHUB_TOKEN: token },
});
if (r.status !== 0) {
  console.error(JSON.stringify({ ok: false, stderr: (r.stderr || r.stdout || "").slice(0, 300) }));
  process.exit(1);
}
console.log(JSON.stringify({ ok: true, secret: name, repo }));