/**
 * Pipeline completo de rentabilidad (prod/CI).
 * Fases: renta CP → sync ROI numérico → precompute → absurdos → oportunidades.
 */
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { loadJobEnv } from "./lib/load-env.mjs";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "../..");
loadJobEnv();

const steps = [
  "scripts/jobs/refresh-rent-stats-by-postal.mjs",
  "scripts/jobs/sync-listing-roi.mjs",
  "scripts/jobs/precompute-roi.mjs",
  "scripts/jobs/recompute-absurd-roi.mjs",
  "scripts/jobs/sync-listing-opportunities.mjs",
];

const skip = new Set(
  (process.env.ROI_PIPELINE_SKIP ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
);

if (
  process.env.ENGINE_V2_ACTIVE === "1" &&
  steps.includes("scripts/jobs/sync-listing-opportunities.mjs")
) {
  skip.add("scripts/jobs/sync-listing-opportunities.mjs");
}

for (const step of steps) {
  if (skip.has(step)) {
    console.log("skip", step);
    continue;
  }
  console.log("\n===", step, "===\n");
  const r = spawnSync(process.execPath, [path.join(root, step)], {
    cwd: root,
    env: {
      ...process.env,
      ROI_CONCURRENCY: process.env.ROI_CONCURRENCY ?? "8",
      OPPORTUNITY_CONCURRENCY: process.env.OPPORTUNITY_CONCURRENCY ?? "16",
    },
    stdio: "inherit",
  });
  if (r.status !== 0) {
    console.error("failed", step, r.status);
    process.exit(r.status ?? 1);
  }
}

console.log(JSON.stringify({ ok: true, pipeline: steps.filter((s) => !skip.has(s)) }));