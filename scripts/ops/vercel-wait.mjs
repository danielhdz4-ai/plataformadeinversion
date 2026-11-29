import { readFileSync } from "node:fs";

const token = JSON.parse(
  readFileSync(process.env.USERPROFILE + "/AppData/Roaming/com.vercel.cli/Data/auth.json", "utf8")
).token;
const team = "team_rHcVB3GSmR2jYuRDbivWbbHu";
const id = process.argv[2];
const h = { authorization: `Bearer ${token}` };

let last = "";
for (let i = 0; i < 80; i++) {
  const j = await (await fetch(`https://api.vercel.com/v13/deployments/${id}?teamId=${team}`, { headers: h })).json();
  const state = j.readyState ?? j.error?.code ?? "?";
  if (state !== last) {
    console.log(new Date().toISOString().slice(11, 19), state);
    last = state;
  }
  if (state === "READY" || state === "ERROR" || state === "CANCELED") {
    console.log("url:", j.url);
    if (j.errorMessage) console.log("error:", j.errorMessage);
    if (state === "ERROR") {
      const ev = await (await fetch(`https://api.vercel.com/v3/deployments/${id}/events?teamId=${team}&direction=backward&limit=60`, { headers: h })).json();
      for (const e of Array.isArray(ev) ? ev : []) {
        const txt = (e.payload?.text ?? "").trim();
        if (txt) console.log(" ·", txt.slice(0, 300));
      }
    }
    break;
  }
  await new Promise((r) => setTimeout(r, 5000));
}
