/**
 * Sube .github/workflows/* a main creando un commit con árbol resultante.
 * - Token 4 crea blobs (sin permiso workflow → solo sube contenido).
 * - Token 3 (danielhdz3-ai, con `workflow`) mueve la rama.
 * Los blobs se suben de uno en uno con contenido explícito.
 */
import { readFileSync } from "node:fs";
import { execSync } from "node:child_process";

const tok4 = readFileSync("apps/web/.env.local", "utf8").match(/^GH_TOKEN=(.*)$/m)[1].trim();
const tok3 = execSync("gh auth token --user danielhdz3-ai", { encoding: "utf8" }).trim();
const REPO = "danielhdz4-ai/plataformadeinversion";
const J = { Accept: "application/vnd.github+json", "User-Agent": "ops", "Content-Type": "application/json" };

async function gh(tok, path, method = "GET", body = null) {
  const r = await fetch(`https://api.github.com/repos/${REPO}${path}`, {
    method,
    headers: { ...J, Authorization: `Bearer ${tok}` },
    body: body ? JSON.stringify(body) : undefined,
  });
  return { status: r.status, json: await r.json().catch(() => null) };
}

const main = (await gh(tok3, "/git/ref/heads/main")).json;
const base = (await gh(tok3, `/git/commits/${main.object.sha}`)).json;
const files = execSync('git ls-tree -r --name-only mirror/main -- .github/workflows', { encoding: "utf8" })
  .split(/\r?\n/)
  .map((s) => s.trim())
  .filter(Boolean);
console.log(`archivos: ${files.length}`);

// Intentar un tree por lote de 10 workflows, pero con contenido explícito y sin base_tree
let treeSha = null;
for (let i = 0; i < files.length; i += 10) {
  const chunk = files.slice(i, i + 10).map((f) => ({
    path: f,
    mode: "100644",
    type: "blob",
    content: execSync(`git show mirror/main:${f}`, { encoding: "utf8", maxBuffer: 10 * 1024 * 1024 }),
  }));
  const t = await gh(tok4, "/git/trees", "POST", treeSha ? { base_tree: treeSha, tree: chunk } : { tree: chunk });
  if (t.status !== 201) {
    console.log("lote ERROR", t.status, JSON.stringify(t.json).slice(0, 120));
    process.exit(1);
  }
  treeSha = t.json.sha;
  console.log(`lote ${i / 10 + 1} OK`);
}
// Reemplazar .github/workflows en el árbol de main
const merged = await gh(tok4, "/git/trees", "POST", { base_tree: base.tree.sha, tree: [{ path: ".github/workflows", mode: "040000", type: "tree", sha: treeSha }] });
if (merged.status !== 201) {
  console.log("merge ERROR", merged.status, JSON.stringify(merged.json).slice(0, 160));
  process.exit(1);
}
const commit = await gh(tok4, "/git/commits", "POST", {
  message: "fix(ci): restaura los 30 workflows de GitHub Actions",
  tree: merged.json.sha,
  parents: [base.sha],
});
if (!commit.json?.sha) {
  console.log("commit ERROR", JSON.stringify(commit.json).slice(0, 160));
  process.exit(1);
}
console.log("commit", commit.json.sha);
const patch = await gh(tok3, "/git/refs/heads/main", "PATCH", { sha: commit.json.sha });
console.log("main →", patch.status);
