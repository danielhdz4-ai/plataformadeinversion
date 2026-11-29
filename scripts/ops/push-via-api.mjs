/**
 * Push a main usando la API de GitHub (contents + tree/commit).
 * Evita el rechazo de git por falta de scope `workflow`: no toca workflows.
 *
 * Uso: node scripts/ops/push-via-api.mjs
 */
import { readFileSync } from "node:fs";
import { execSync } from "node:child_process";
import { createHash } from "node:crypto";

const env = readFileSync("apps/web/.env.local", "utf8");
const tok = env.match(/^GH_TOKEN=(.*)$/m)[1].trim();
const OWNER = "danielhdz4-ai";
const REPO = "plataformadeinversion";
const BRANCH = "main";
const H = { Authorization: `Bearer ${tok}`, Accept: "application/vnd.github+json", "User-Agent": "radar-ops" };

const api = async (path, init = {}) => {
  const r = await fetch(`https://api.github.com/repos/${OWNER}/${REPO}${path}`, { ...init, headers: { ...H, ...init.headers } });
  const t = await r.text();
  if (!r.ok) throw new Error(`${r.status} ${path}: ${t.slice(0, 300)}`);
  return t ? JSON.parse(t) : null;
};

// Archivos cambiados que no sean workflows (git diff sin tocar .github)
const changed = execSync("git status --porcelain", { encoding: "utf8" })
  .split(/\r?\n/)
  .filter(Boolean)
  .map((l) => ({ status: l.slice(0, 2).trim(), file: l.slice(3).trim().replace(/^"|"$/g, "") }))
  .filter((c) => !c.file.startsWith(".github/workflows/") && !c.file.includes("gh-token"));

const headSha = execSync("git rev-parse HEAD", { encoding: "utf8" }).trim();
const commitMsg = process.argv[2] ?? "feat(data): catastro masivo + superficie catastral en resumen y ficha";

const ref = await api(`/git/ref/heads/${BRANCH}`);
const baseCommit = await api(`/git/commits/${ref.object.sha}`);

const tree = [];
for (const c of changed) {
  const content = readFileSync(c.file);
  const blob = await api("/git/blobs", {
    method: "POST",
    body: JSON.stringify({ content: content.toString("base64"), encoding: "base64" }),
  });
  tree.push({ path: c.file, mode: "100644", type: "blob", sha: blob.sha });
  console.log(`blob ${c.status || "M"} ${c.file}`);
}

const newTree = await api("/git/trees", {
  method: "POST",
  body: JSON.stringify({ base_tree: baseCommit.tree.sha, tree }),
});
const commit = await api("/git/commits", {
  method: "POST",
  body: JSON.stringify({ message: commitMsg, tree: newTree.sha, parents: [baseCommit.sha] }),
});
await api(`/git/refs/heads/${BRANCH}`, { method: "PATCH", body: JSON.stringify({ sha: commit.sha, force: false }) });
console.log(`OK ${commit.sha.slice(0, 7)} (local ${headSha.slice(0, 7)})`);
