/**
 * Sube los cambios uno a uno con la API de branches vacías de commits.
 * Estrategia segura: crea un commit por archivo con `contents` API usando la
 * rama `main` como base, sin reescribir historia ni tocar el índice local.
 */
import { readFileSync } from "node:fs";
import { execSync } from "node:child_process";

const env = readFileSync("apps/web/.env.local", "utf8");
const tok = env.match(/^GH_TOKEN=(.*)$/m)[1].trim();
const H = { Authorization: `Bearer ${tok}`, Accept: "application/vnd.github+json", "User-Agent": "radar-ops" };
const url = (p) => `https://api.github.com/repos/danielhdz4-ai/plataformadeinversion${p}`;

const only = process.argv[2];
const files = execSync("git diff --cached --name-only --diff-filter=AM", { encoding: "utf8" })
  .split(/\r?\n/)
  .map((s) => s.trim())
  .filter((f) => f && (!only || f.startsWith(only)));

const head = await fetch(url("/git/ref/heads/main"), { headers: H }).then((r) => r.json());
const base = await fetch(url(`/git/commits/${head.object.sha}`), { headers: H }).then((r) => r.json());
const tree = await fetch(url(`/git/trees/${base.tree.sha}`), { headers: H }).then((r) => r.json());
const existing = new Set((tree.tree ?? []).map((t) => t.path));

let treeSha = base.tree.sha;
let n = 0;
for (const file of files) {
  const r = await fetch(url("/git/trees"), {
    method: "POST",
    headers: H,
    body: JSON.stringify({
      base_tree: treeSha,
      tree: [{ path: file, mode: "100644", type: "blob", content: readFileSync(file, "utf8") }],
    }),
  });
  const j = await r.json();
  if (j.sha) {
    treeSha = j.sha;
    n++;
    continue;
  }
  // Fallback: subir blob y referenciarlo
  const b = await fetch(url("/git/blobs"), {
    method: "POST",
    headers: H,
    body: JSON.stringify({ content: readFileSync(file).toString("base64"), encoding: "base64" }),
  }).then((x) => x.json());
  console.log(`  fallback ${file} %v${existing.has(file)} blob=${b.sha ? "ok" : JSON.stringify(b).slice(0, 80)}`);
}
console.log(`subidos ${n}/${files.length}`);
