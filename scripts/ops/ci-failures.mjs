/** Deep-link al run fallido de CI y lista sus pasos fallidos. */
import fs from "node:fs";

const env = Object.fromEntries(
  fs
    .readFileSync(".env.local", "utf8")
    .split(/\r?\n/)
    .filter((l) => l.includes("=") && !l.trim().startsWith("#"))
    .map((l) => [l.slice(0, l.indexOf("=")).trim(), l.slice(l.indexOf("=") + 1).trim()])
);
const token = env.GH_TOKEN;
const repo = "danielhdz4-ai/plataformadeinversion";

const gh = async (p) => {
  const r = await fetch(`https://api.github.com${p}`, {
    headers: { authorization: `Bearer ${token}`, accept: "application/vnd.github+json" },
  });
  return r.json();
};

const runs = await gh(`/repos/${repo}/actions/runs?per_page=20`);
const ci = (runs.workflow_runs || []).filter((r) => r.name === "CI").slice(0, 6);
for (const r of ci) {
  console.log(`\n${r.conclusion} ${r.created_at} ${r.head_sha.slice(0, 7)} ${r.html_url}`);
  if (r.conclusion === "failure") {
    const jobs = await gh(`/repos/${repo}/actions/runs/${r.id}/jobs`);
    for (const j of jobs.jobs || []) {
      console.log(`  job ${j.name}: ${j.conclusion}`);
      for (const s of j.steps || []) {
        if (s.conclusion === "failure") console.log(`    ✗ ${s.name}`);
      }
    }
  }
}
