/**
 * Backfill is_listable (recalcula TODAS las ventas activas).
 * node --env-file=apps/web/.env.local scripts/jobs/backfill-listable.mjs
 */
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const r = spawnSync(
  process.execPath,
  ["scripts/ops/listable-audit-backfill.mjs", "--apply"],
  { cwd: root, stdio: "inherit", env: process.env }
);
process.exit(r.status ?? 1);