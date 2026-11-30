/**
 * Pipeline completo de rentabilidad (prod/CI).
 * Fases: renta CP → sync ROI numérico → precompute → absurdos → oportunidades.
 */
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "../..");
for (const rel of [".env.local", "apps/web/.env.local", "/tmp/vercel-prod.env"]) {
  try {
    for (const line of readFileSync(path.join(root, rel), "utf8").split(/\r?\n/)) {
      if (!line.includes("=") || line.trim().startsWith("#")) continue;
      const i = line.indexOf("=");
      const k = line.slice(0, i).trim();
      if (!process.env[k]) process.env[k] = line.slice(i + 1).trim();
    }
  } catch {}
}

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