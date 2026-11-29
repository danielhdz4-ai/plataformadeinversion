/** Estado del despliegue en curso (web) — sin secretos. */
import { readFileSync } from "node:fs";

const t = JSON.parse(
  readFileSync(process.env.USERPROFILE + "/AppData/Roaming/com.vercel.cli/Data/auth.json", "utf8")
).token;
const T = "team_rHcVB3GSmR2jYuRDbivWbbHu";
const P = "prj_xdn7VWISpdrnwhWZmkACtk7nwFwe";

const list = await (await fetch(`https://api.vercel.com/v6/deployments?teamId=${T}&projectId=${P}&limit=2`, {
  headers: { authorization: "Bearer " + t },
})).json();
for (const d of list.deployments ?? []) {
  console.log(d.uid, d.readyState, d.target, (d.meta ?? {}).githubCommitSha?.slice(0, 7) ?? "");
  const dep = await (
    await fetch(`https://api.vercel.com/v13/deployments/${d.uid}?teamId=${T}`, { headers: { authorization: "Bearer " + t } })
  ).json();
  console.log("  env keys:", (dep.env ?? []).map((e) => e.key).join(",") || "(vacío)");
  console.log("  build:", dep.projectSettings?.buildCommand, "| out:", dep.projectSettings?.outputDirectory);
}
