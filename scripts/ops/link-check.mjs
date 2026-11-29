import { readFileSync } from "node:fs";

const token = JSON.parse(
  readFileSync(process.env.USERPROFILE + "/AppData/Roaming/com.vercel.cli/Data/auth.json", "utf8")
).token;
const base = "https://api.vercel.com";
const team = "team_yN8gR7wkkLDI7h8dXU4M3kQc";
const pid = "prj_xdHuDyoe3twsVCjnKozSdal5D9KK";

const headers = { authorization: `Bearer ${token}`, "content-type": "application/json" };

const cur = await (await fetch(`${base}/v9/projects/${pid}?teamId=${team}`, { headers })).json();
console.log("link actual:", JSON.stringify(cur.link ?? null));

const res = await fetch(`${base}/v9/projects/${pid}/link?teamId=${team}`, {
  method: "POST",
  headers,
  body: JSON.stringify({ type: "github", repo: "danielhdz4-ai/plataformadeinversion" }),
});
console.log("LINK:", res.status, (await res.text()).slice(0, 400));
const after = await (await fetch(`${base}/v9/projects/${pid}?teamId=${team}`, { headers })).json();
console.log("link nuevo:", JSON.stringify(after.link ?? null), "| root:", after.rootDirectory);
