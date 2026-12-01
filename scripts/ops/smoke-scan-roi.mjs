/**
 * Smoke: ejecuta runScanForPolygon contra BD real (requiere .env.local).
 * Uso: node scripts/ops/smoke-scan-roi.mjs
 */
import { spawnSync } from "node:child_process";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { loadJobEnv } from "../jobs/lib/load-env.mjs";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, "../..");
loadJobEnv();

const r = spawnSync(
  "pnpm",
  ["exec", "tsx", "scripts/smoke-scan-roi.ts"],
  { cwd: resolve(root, "apps/web"), env: process.env, encoding: "utf8", maxBuffer: 20 * 1024 * 1024 }
);
if (r.stdout) process.stdout.write(r.stdout);
if (r.stderr) process.stderr.write(r.stderr);
process.exit(r.status ?? 1);