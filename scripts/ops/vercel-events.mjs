import { readFileSync } from "node:fs";

const token = JSON.parse(
  readFileSync(process.env.USERPROFILE + "/AppData/Roaming/com.vercel.cli/Data/auth.json", "utf8")
).token;
const team = process.env.VERCEL_TEAM_ID ?? "team_rHcVB3GSmR2jYuRDbivWbbHu";
const h = { authorization: `Bearer ${token}` };

for (const id of process.argv.slice(2)) {
  const ev = await fetch(`https://api.vercel.com/v3/deployments/${id}/events?teamId=${team}&limit=-1`, { headers: h });
  const text = await ev.text();
  const lines = text.split("\n").filter(Boolean);
  console.log(`\n=== ${id} (${lines.length} eventos) ===`);
  let n = 0;
  for (const line of lines) {
    let e;
    try {
      e = JSON.parse(line.slice(line.indexOf("{")));
    } catch {
      continue;
    }
    const t = (e.payload?.text ?? e.text ?? "").trim();
    if (!t) continue;
    if (/Progress: resolved|downloaded, added|reused/.test(t)) continue;
    console.log(t.slice(0, 260));
    if (++n > 40) break;
  }
}
