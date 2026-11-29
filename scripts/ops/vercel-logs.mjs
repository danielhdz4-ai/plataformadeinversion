import { readFileSync } from "node:fs";

const token = JSON.parse(
  readFileSync(process.env.USERPROFILE + "/AppData/Roaming/com.vercel.cli/Data/auth.json", "utf8")
).token;
const team = "team_rHcVB3GSmR2jYuRDbivWbbHu";
const id = process.argv[2];
const h = { authorization: `Bearer ${token}` };

// V3 devuelve NDJSON completo; guardamos y filtramos las líneas relevantes.
const res = await fetch(`https://api.vercel.com/v3/deployments/${id}/events?teamId=${team}&builds=1&limit=-1`, { headers: h });
const text = await res.text();
const skip = /Progress: resolved|reused|downloaded, added|^[+·]\s|Scope:|Store Path|Virtual store|Lockfile|WARN|Done in|packages\/|apps\/web\s+\|/;
let n = 0;
for (const line of text.split("\n")) {
  const parts = line.split("\t");
  const json = parts.slice(2).join("\t");
  if (!json.trim()) continue;
  let e;
  try {
    e = JSON.parse(json);
  } catch {
    continue;
  }
  const t = (e.payload?.text ?? e.text ?? "").trim();
  if (!t || skip.test(t)) continue;
  console.log(t.slice(0, 400));
  if (++n > 60) break;
}
