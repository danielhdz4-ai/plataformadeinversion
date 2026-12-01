/**
 * Dispara workflows de datos en GitHub (scrapers + oportunidades + ROI).
 * Requiere `gh auth` con permiso `actions:write` en danielhdz4-ai.
 */
import { spawnSync } from "node:child_process";

const workflows = [
  ["scrape-bank-portals.yml", {}],
  ["scrape-p1-portals.yml", { max_listings: "1200" }],
  ["scrape-pisos-sale.yml", {}],
  ["scrape-kelify-spain.yml", {}],
  ["sync-opportunities.yml", {}],
  ["precompute-roi.yml", {}],
];

const repo = process.env.GITHUB_REPOSITORY ?? "danielhdz4-ai/plataformadeinversion";
const results = [];

for (const [file, inputs] of workflows) {
  const args = ["workflow", "run", file, "--repo", repo];
  for (const [k, v] of Object.entries(inputs)) {
    args.push("-f", `${k}=${v}`);
  }
  const r = spawnSync("gh", args, { encoding: "utf8" });
  results.push({
    workflow: file,
    ok: r.status === 0,
    detail: (r.stdout || r.stderr || "").trim().slice(0, 200),
  });
}

console.log(JSON.stringify({ ok: results.every((x) => x.ok), repo, results }, null, 2));
process.exit(results.every((x) => x.ok) ? 0 : 1);