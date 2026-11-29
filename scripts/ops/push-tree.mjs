import { readFileSync } from "node:fs";
const env = readFileSync("apps/web/.env.local", "utf8");
const tok = env.match(/^GH_TOKEN=(.*)$/m)[1].trim();
const H = { Authorization: `Bearer ${tok}`, Accept: "application/vnd.github+json", "User-Agent": "radar-ops" };
const url = (p) => `https://api.github.com/repos/danielhdz4-ai/plataformadeinversion${p}`;

const all = JSON.parse(readFileSync("blobs.json", "utf8"));
const head = await fetch(url("/git/ref/heads/main"), { headers: H }).then((r) => r.json());
const base = await fetch(url(`/git/commits/${head.object.sha}`), { headers: H }).then((r) => r.json());

const batchSize = Number(process.env.BATCH ?? 40);
let treeSha = base.tree.sha;
for (let i = 0; i < all.length; i += batchSize) {
  const chunk = all.slice(i, i + batchSize);
  const r = await fetch(url("/git/trees"), {
    method: "POST",
    headers: H,
    body: JSON.stringify({ base_tree: treeSha, tree: chunk }),
  });
  const j = await r.json();
  console.log(`lote ${i / batchSize + 1} (${chunk.length}) → ${r.status}`);
  if (!j.sha) {
    console.log(JSON.stringify(j).slice(0, 200), chunk.map((c) => c.path).slice(0, 3));
    process.exit(1);
  }
  treeSha = j.sha;
}

const c = await fetch(url("/git/commits"), {
  method: "POST",
  headers: H,
  body: JSON.stringify({
    message: process.argv[2] ?? "chore(repo): restaura arbol de trabajo",
    tree: treeSha,
    parents: [base.sha],
  }),
});
const commit = await c.json();
if (!commit.sha) {
  console.log("commit err", JSON.stringify(commit).slice(0, 200));
  process.exit(1);
}
const u = await fetch(url("/git/refs/heads/main"), {
  method: "PATCH",
  headers: H,
  body: JSON.stringify({ sha: commit.sha }),
});
console.log("PATCH", u.status, commit.sha.slice(0, 7));
