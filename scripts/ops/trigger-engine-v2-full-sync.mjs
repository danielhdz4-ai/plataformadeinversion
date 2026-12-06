#!/usr/bin/env node
/**
 * Dispara sync ENGINE v2 completo (sombra + publicación en listings).
 * Requiere gh con permiso actions:write.
 */
import { spawnSync } from "node:child_process";

const repo = process.env.GITHUB_REPOSITORY ?? "danielhdz4-ai/plataformadeinversion";
const pages = process.env.ENGINE_SHADOW_PAGES ?? "auto";

const args = [
  "workflow",
  "run",
  "launch-gate-engine-sync.yml",
  "--repo",
  repo,
  "-f",
  `shadow_pages=${pages}`,
  "-f",
  "full_catalog=true",
];

const r = spawnSync("gh", args, { encoding: "utf8" });
if (r.status !== 0) {
  console.error((r.stderr || r.stdout || "").trim());
  process.exit(r.status ?? 1);
}
console.log((r.stdout || "").trim() || "workflow dispatched");

const roi = spawnSync(
  "gh",
  ["workflow", "run", "precompute-roi.yml", "--repo", repo],
  { encoding: "utf8" }
);
console.log(
  JSON.stringify({
    engineSync: true,
    precomputeRoi: roi.status === 0,
    precomputeDetail: (roi.stderr || roi.stdout || "").trim().slice(0, 200),
  })
);
process.exit(roi.status === 0 ? 0 : 1);