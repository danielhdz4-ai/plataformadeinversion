/**
 * Deploy de producción desde un commit de main en GitHub (repo danielhdz4-ai),
 * proyecto canónico "web". Sin subir fichiers: Vercel clona de GitHub.
 *
 * Uso: node scripts/ops/deploy-main.mjs [sha]
 *
 * Siempre hace `git fetch origin main` y, sin sha explícito, despliega origin/main.
 * No despliega un sha distinto de origin/main salvo que lo pases como argumento.
 */
import { spawnSync } from "node:child_process";
import { addVercelAuth } from "./vercel-auth.mjs";

const TEAM = "team_rHcVB3GSmR2jYuRDbivWbbHu";
const WEB = "prj_xdn7VWISpdrnwhWZmkACtk7nwFwe";
const REPO_ID = 1423212216; // danielhdz4-ai/plataformadeinversion
const headers = { "content-type": "application/json" };
addVercelAuth(headers);

function gitRef(ref) {
  const r = spawnSync("git", ["rev-parse", ref], { encoding: "utf8" });
  if (r.status !== 0) throw new Error(`git rev-parse ${ref}: ${r.stderr || r.status}`);
  return r.stdout.trim();
}

spawnSync("git", ["fetch", "origin", "main"], { stdio: "inherit" });
const originMain = gitRef("origin/main");
const arg = process.argv[2]?.trim();
const sha = arg ?? originMain;

if (!arg && sha !== originMain) {
  console.error(`ABORT: origin/main=${originMain} no coincide con sha=${sha}`);
  process.exit(1);
}
if (arg && arg.length < 40) {
  const full = spawnSync("git", ["rev-parse", arg], { encoding: "utf8" });
  if (full.status === 0 && full.stdout.trim() !== originMain) {
    console.warn(
      `AVISO: despliegue sha ${full.stdout.trim().slice(0, 7)} ≠ origin/main ${originMain.slice(0, 7)}`
    );
  }
}

console.error(`deploy-main: sha=${sha.slice(0, 12)} (origin/main ${originMain.slice(0, 12)})`);

const r = await fetch(`https://api.vercel.com/v13/deployments?teamId=${TEAM}&forceNew=1`, {
  method: "POST",
  headers,
  body: JSON.stringify({
    name: "web",
    project: WEB,
    target: "production",
    gitSource: { type: "github", ref: "main", repoId: REPO_ID, sha },
  }),
});
const json = await r.json();
if (json.error) {
  console.error(JSON.stringify(json.error));
  process.exit(1);
}
console.log(json.id);