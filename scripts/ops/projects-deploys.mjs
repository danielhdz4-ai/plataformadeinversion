import { readFileSync } from "node:fs";

const token = JSON.parse(
  readFileSync(process.env.USERPROFILE + "/AppData/Roaming/com.vercel.cli/Data/auth.json", "utf8")
).token;
const team = "team_rHcVB3GSmR2jYuRDbivWbbHu";
const h = { authorization: `Bearer ${token}` };

const res = await fetch(`https://api.vercel.com/v9/projects?teamId=${team}&limit=50`, { headers: h });
const j = await res.json();
const names = ["plataformadeinversion", "web"];
for (const p of j.projects ?? []) {
  if (!names.includes(p.name)) continue;
  const d = await (
    await fetch(`https://api.vercel.com/v6/deployments?teamId=${team}&projectId=${p.id}&limit=3`, { headers: h })
  ).json();
  console.log(`\n${p.name} (${p.id}) root=${p.rootDirectory} install=${p.installCommand}`);
  for (const dep of d.deployments ?? []) {
    const impl = dep.target === "production" ? "PROD" : "preview";
    console.log(`  ${impl} ${dep.readyState ?? dep.state} ${dep.url} ${dep.meta?.githubCommitRef ?? ""} ${dep.meta?.githubCommitSha?.slice(0, 7) ?? ""}`);
  }
}
