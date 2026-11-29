/**
 * Sube una lista explícita de archivos al repo canónico por la API de GitHub.
 * Uso: node scripts/ops/push-files.mjs "mensaje" ruta1 ruta2 ...
 * Reutiliza el token con scope workflow (danielhdz3-ai) para crear árboles.
 */
import { readFileSync } from "node:fs";
import { execSync } from "node:child_process";

const [msg, ...files] = process.argv.slice(2);
if (!msg || !files.length) {
  console.error("Uso: node scripts/ops/push-files.mjs <mensaje> <archivos...>");
  process.exit(1);
}
const tok4 = readFileSync("apps/web/.env.local", "utf8").match(/^GH_TOKEN=(.*)$/m)[1].trim();
const tok3 = execSync("gh auth token --user danielhdz3-ai", { encoding: "utf8" }).trim();
const REPO = "danielhdz4-ai/plataformadeinversion";
const H = (tok) => ({ Authorization: `Bearer ${tok}`, Accept: "application/vnd.github+json", "User-Agent": "ops", "Content-Type": "application/json" });

const call = async (tok, path, method = "GET", body = null) => {
  const r = await fetch(`https://api.github.com/repos/${REPO}${path}`, {
    method,
    headers: H(tok),
    body: body ? JSON.stringify(body) : undefined,
  });
  return { status: r.status, json: await r.json().catch(() => null) };
};

const blobs = [];
for (const f of files) {
  const b = await call(tok4, "/git/blobs", "POST", {
    content: readFileSync(f).toString("base64"),
    encoding: "base64",
  });
  if (b.status !== 201) {
    console.error("blob error", f, b.status);
    process.exit(1);
  }
  blobs.push({ path: f.replace(/\\/g, "/"), mode: "100644", type: "blob", sha: b.json.sha });
}

const main = (await call(tok3, "/git/ref/heads/main")).json;
const base = (await call(tok3, `/git/commits/${main.object.sha}`)).json;
const tree = await call(tok3, "/git/trees", "POST", { base_tree: base.tree.sha, tree: blobs });
if (tree.status !== 201) {
  console.error("tree error", tree.status, tree.json?.message);
  process.exit(1);
}
const commit = await call(tok3, "/git/commits", "POST", { message: msg, tree: tree.json.sha, parents: [base.sha] });
if (!commit.json?.sha) {
  console.error("commit error", commit.status);
  process.exit(1);
}
const upd = await call(tok3, "/git/refs/heads/main", "PATCH", { sha: commit.json.sha });
console.log(`${files.length} archivos · main → ${upd.status} · ${commit.json.sha.slice(0, 7)}`);
