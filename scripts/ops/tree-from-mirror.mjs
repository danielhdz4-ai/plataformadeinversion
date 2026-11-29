/**
 * Inserta blobs usando las entradas EXACTAS de un tree existente.
 */
import { readFileSync } from "node:fs";

const tok4 = readFileSync("apps/web/.env.local", "utf8").match(/^GH_TOKEN=(.*)$/m)[1].trim();
const REPO = "danielhdz4-ai/plataformadeinversion";
const H = { Authorization: `Bearer ${tok4}`, Accept: "application/vnd.github+json", "User-Agent": "ops", "Content-Type": "application/json" };
const get = async (p) => (await fetch(`https://api.github.com/repos/${REPO}${p}`, { headers: H })).json();
const post = async (p, body) => {
  const r = await fetch(`https://api.github.com/repos/${REPO}${p}`, { method: "POST", headers: H, body: JSON.stringify(body) });
  const j = await r.json();
  if (!j.sha) throw new Error(`${p} ${r.status} ${JSON.stringify(j).slice(0, 160)}`);
  return j;
};

const main = await get("/git/ref/heads/main");
const base = await get(`/git/commits/${main.object.sha}`);
const src = await get("/git/trees/mirror-src?recursive=0").catch(() => null);

// Los blobs de workflows viven en el tree del mirror; los reutilizamos por SHA
const mirrorTree = await get(`/git/trees/${process.env.MIRROR_TREE}?recursive=1`);
const wf = mirrorTree.tree.filter((t) => t.path.startsWith(".github/workflows/") && t.type === "blob");
console.log("workflows fuente:", wf.length, src ? "" : "");

const tree = await post("/git/trees", { base_tree: base.tree.sha, tree: wf });
console.log("tree", tree.sha.slice(0, 7));
const commit = await post("/git/commits", {
  message: process.argv[2] ?? "fix(ci): restaura workflows",
  tree: tree.sha,
  parents: [base.sha],
});
console.log("commit", commit.sha);
