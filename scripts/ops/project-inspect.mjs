import { readFileSync } from "node:fs";

const token = JSON.parse(
  readFileSync(process.env.USERPROFILE + "/AppData/Roaming/com.vercel.cli/Data/auth.json", "utf8")
).token;
const team = "team_rHcVB3GSmR2jYuRDbivWbbHu";
const h = { authorization: `Bearer ${token}` };

const res = await fetch(`https://api.vercel.com/v9/projects/prj_az4R0dOphlvRXnmHaoXnhU9SOzIP?teamId=${team}`, { headers: h });
const p = await res.json();
const keys = ["id", "name", "rootDirectory", "installCommand", "buildCommand", "framework", "nodeVersion", "outputDirectory", "settings", "link"];
for (const k of keys) console.log(k + ":", JSON.stringify(p[k]));
const dom = await (await fetch(`https://api.vercel.com/v9/projects/prj_az4R0dOphlvRXnmHaoXnhU9SOzIP/domains?teamId=${team}`, { headers: h })).json();
console.log("domains:", (dom.domains ?? []).map((d) => `${d.name}${d.verified ? "" : " (sin verificar)"}`).join(", "));
