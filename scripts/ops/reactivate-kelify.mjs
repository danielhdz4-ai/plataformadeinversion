/**
 * Reactiva el scraper Kelify (Prompt 23 follow-up §5).
 * Habilita de nuevo los workflows de Kelify desactivados con disable-heavy-gh-workflows.
 *
 *   node scripts/ops/reactivate-kelify.mjs [--dispatch]
 */
import { readGithubToken, resolveGithubRepo } from "./lib/github-remote.mjs";

const token = readGithubToken();
const repo = resolveGithubRepo();
if (!token) {
  console.error("Falta GH_TOKEN en .env.local");
  process.exit(1);
}
const headers = {
  Authorization: `Bearer ${token}`,
  Accept: "application/vnd.github+json",
  "X-GitHub-Api-Version": "2022-11-28",
  "Content-Type": "application/json",
};

const me = await fetch("https://api.github.com/user", { headers }).then((r) => r.json());
console.log("GH_TOKEN account:", me.login);

const files = ["scrape-kelify-spain.yml", "scrape-kelify-sale.yml", "scrape-kelify-tier1.yml"];
let ok = true;
for (const file of files) {
  const r = await fetch(`https://api.github.com/repos/${repo}/actions/workflows/${file}/enable`, {
    method: "PUT",
    headers,
  });
  const body = r.status === 204 ? "enabled" : await r.text();
  console.log(r.ok ? "enabled " : "FAIL    ", file, r.status, body.slice(0, 120));
  if (!r.ok) ok = false;
}

// Estado actual
const list = await fetch(`https://api.github.com/repos/${repo}/actions/workflows?per_page=100`, {
  headers,
}).then((r) => r.json());
for (const w of (list.workflows ?? []).filter((w) => /kelify/i.test(w.name))) {
  console.log("·", w.name, "→", w.state);
}

if (process.argv.includes("--dispatch")) {
  const r = await fetch(`https://api.github.com/repos/${repo}/actions/workflows/scrape-kelify-spain.yml/dispatches`, {
    method: "POST",
    headers,
    body: JSON.stringify({ ref: "main", inputs: { max_per_city: "150" } }),
  });
  console.log("dispatch kelify-spain:", r.status, r.ok ? "ok" : (await r.text()).slice(0, 160));
  if (!r.ok) ok = false;
}
process.exitCode = ok ? 0 : 1;
