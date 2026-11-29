/**
 * Deploy de producción desde el último commit de main en GitHub (repo danielhdz4-ai),
 * en el proyecto canónico "web". Sin subir ficheros: Vercel clona de GitHub.
 *
 * Uso: node scripts/ops/deploy-main.mjs [sha]
 */
import { readFileSync } from "node:fs";
import { spawn } from "node:child_process";

const TEAM = "team_rHcVB3GSmR2jYuRDbivWbbHu";
const WEB = "prj_xdn7VWISpdrnwhWZmkACtk7nwFwe";
const REPO_ID = 1423212216; // danielhdz4-ai/plataformadeinversion
const token = JSON.parse(
  readFileSync(process.env.USERPROFILE + "/AppData/Roaming/com.vercel.cli/Data/auth.json", "utf8")
).token;

const arg = process.argv[2];
const sha =
  arg ??
  (await new Promise((res) => {
    const c = spawn("git", ["rev-parse", "origin/main"]);
    let out = "";
    c.stdout.on("data", (d) => (out += d));
    c.on("close", () => res(out.trim()));
  }));

const r = await fetch(`https://api.vercel.com/v13/deployments?teamId=${TEAM}&forceNew=1`, {
  method: "POST",
  headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
  body: JSON.stringify({
    name: "web",
    project: WEB,
    target: "production",
    gitSource: { type: "github", ref: "main", repoId: REPO_ID, sha },
  }),
});
const json = await r.json();
console.log(json.id ?? JSON.stringify(json.error ?? json).slice(0, 240));
