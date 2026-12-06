#!/usr/bin/env node
/**
 * Fuerza SEO_LAUNCH=off en proyecto web (production + preview).
 * Requiere sesión Vercel danielhdz4-ai (§2 MEMORIA-PROYECTO-OPS).
 */
import { spawnSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const web = join(dirname(fileURLToPath(import.meta.url)), "../../apps/web");
const scope = process.env.VERCEL_SCOPE ?? "danielhdz4-ais-projects";

const keys = [
  ["SEO_LAUNCH", "off"],
  ["NEXT_PUBLIC_SEO_LAUNCH", "off"],
];

const vercelEnv = {
  ...process.env,
  VERCEL_ORG_ID: process.env.VERCEL_ORG_ID ?? "team_rHcVB3GSmR2jYuRDbivWbbHu",
};

for (const [key, value] of keys) {
  for (const target of ["production", "preview", "development"]) {
    const typeFlag = key.startsWith("NEXT_PUBLIC_") ? "--type plain" : "--type plain";
    const cmd =
      `npx vercel@latest env add ${key} ${target} --scope ${scope} --yes --force ${typeFlag} ` +
      `--value ${JSON.stringify(value)}`;
    const r = spawnSync(cmd, { cwd: web, encoding: "utf8", shell: true, env: vercelEnv });
    if (r.status !== 0) {
      console.error(key, target, (r.stderr || r.stdout || "").trim());
      process.exit(r.status ?? 1);
    }
    console.log("ok", key, target);
  }
}