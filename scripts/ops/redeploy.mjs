import { readFileSync } from "node:fs";

const token = JSON.parse(
  readFileSync(process.env.USERPROFILE + "/AppData/Roaming/com.vercel.cli/Data/auth.json", "utf8")
).token;
const h = { authorization: `Bearer ${token}`, "content-type": "application/json" };
const sha = process.argv[2];
const team = process.argv[3];
const pid = process.argv[4];

const res = await fetch(`https://api.vercel.com/v13/deployments?teamId=${team}&forceNew=1`, {
  method: "POST",
  headers: h,
  body: JSON.stringify({
    name: "plataformadeinversion",
    project: pid,
    target: "production",
    gitSource: { type: "github", ref: "main", sha, repoId: 1423212216 },
    meta: { githubCommitSha: sha, githubCommitRef: "main", githubOrg: "danielhdz4-ai", githubRepo: "plataformadeinversion" },
  }),
});
const j = await res.json();
console.log("deploy:", res.status, j.id ?? JSON.stringify(j.error));
if (j.id) (await import("node:fs")).writeFileSync(".dpl.tmp", j.id);
