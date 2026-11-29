/**
 * Push por API de GitHub: sube TODOS los archivos staged (verde) sin saltarse workflows.
 */
import { readFileSync } from "node:fs";
import { execSync } from "node:child_process";

const env = readFileSync("apps/web/.env.local", "utf8");
const tok = env.match(/^GH_TOKEN=(.*)$/m)[1].trim();
const OWNER = "danielhdz4-ai";
const REPO = "plataformadeinversion";
const BRANCH = "main";
const H = { Authorization: `Bearer ${tok}`, Accept: "application/vnd.github+json", "User-Agent": "radar-ops" };

const api = async (path, init = {}) => {
  const r = await fetch(`https://api.github.com/repos/${OWNER}/${REPO}${path}`, {
    ...init,
    headers: { ...H, ...(init.headers ?? {}) },
  });
  const t = await r.text();
  if (!r.ok) throw new Error(`${r.status} ${path}: ${t.slice(0, 200)}`);
  return t ? JSON.parse(t) : null;
};

const staged = execSync("git diff --cached --name-only --diff-filter=AM", { encoding: "utf8" })
  .split(/\r?\n/)
  .map((s) => s.trim())
  .filter(Boolean);

const ref = await api(`/git/ref/heads/${BRANCH}`);
const base = await api(`/git/commits/${ref.object.sha}`);
const tree = [];
for (const file of staged) {
  const blob = await api("/git/blobs", {
    method: "POST",
    body: JSON.stringify({ content: readFileSync(file).toString("base64"), encoding: "base64" }),
  });
  tree.push({ path: file, mode: "100644", type: "blob", sha: blob.sha });
}
console.log(`${staged.length} archivos preparados`);

const newTree = await api("/git/trees", {
  method: "POST",
  body: JSON.stringify({ base_tree: base.tree.sha, tree }),
});
const commit = await api("/git/commits", {
  method: "POST",
  body: JSON.stringify({
    message: process.argv[2] ?? "chore(repo): restaura arbol de trabajo completo",
    tree: newTree.sha,
    parents: [base.sha],
  }),
});
await api(`/git/refs/heads/${BRANCH}`, {
  method: "PATCH",
  body: JSON.stringify({ sha: commit.sha, force: false }),
});
console.log(`OK ${commit.sha}`);
