import { readFileSync } from "node:fs";

const token = JSON.parse(
  readFileSync(process.env.USERPROFILE + "/AppData/Roaming/com.vercel.cli/Data/auth.json", "utf8")
).token;
const team = "team_rHcVB3GSmR2jYuRDbivWbbHu";
const h = { authorization: `Bearer ${token}`, "content-type": "application/json" };
const pid = "prj_az4R0dOphlvRXnmHaoXnhU9SOzIP";

const before = await (await fetch(`https://api.vercel.com/v9/projects/${pid}?teamId=${team}`, { headers: h })).json();
console.log("antes:", JSON.stringify({ root: before.rootDirectory, install: before.installCommand, build: before.buildCommand, out: before.outputDirectory }));

const res = await fetch(`https://api.vercel.com/v9/projects/${pid}`, {
  method: "PATCH",
  headers: h,
  body: JSON.stringify({
    rootDirectory: null,
    installCommand: "cd apps/web && pnpm install",
    buildCommand: "cd apps/web && pnpm --filter @pi/roi-engine build && pnpm --filter @pi/web build",
    outputDirectory: "apps/web/.next",
  }),
});
const j = await res.json();
console.log("PATCH:", res.status, res.status >= 300 ? JSON.stringify(j) : "");
const after = await (await fetch(`https://api.vercel.com/v9/projects/${pid}?teamId=${team}`, { headers: h })).json();
console.log("después:", JSON.stringify({ root: after.rootDirectory, install: after.installCommand, build: after.buildCommand, out: after.outputDirectory }));
