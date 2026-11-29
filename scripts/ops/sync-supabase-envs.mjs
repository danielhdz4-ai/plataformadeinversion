import { readFileSync } from "node:fs";

const token = JSON.parse(
  readFileSync(process.env.USERPROFILE + "/AppData/Roaming/com.vercel.cli/Data/auth.json", "utf8")
).token;
const team = "team_rHcVB3GSmR2jYuRDbivWbbHu";
const pid = "prj_az4R0dOphlvRXnmHaoXnhU9SOzIP";
const h = { authorization: `Bearer ${token}`, "content-type": "application/json" };

const vars = Object.fromEntries(
  readFileSync(".env.local", "utf8")
    .split(/\r?\n/)
    .map((l) => /^([A-Z0-9_]+)=(.*)$/.exec(l.trim()))
    .filter(Boolean)
    .map((m) => [m[1], m[2].replace(/^"|"$/g, "")])
);

const needs = ["NEXT_PUBLIC_SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_ANON_KEY", "SUPABASE_SERVICE_ROLE_KEY"];
for (const name of needs) {
  if (!vars[name]) {
    console.log("falta en local:", name);
    continue;
  }
  const res = await fetch(`https://api.vercel.com/v10/projects/${pid}/env?teamId=${team}&upsert=true`, {
    method: "POST",
    headers: h,
    body: JSON.stringify({
      key: name,
      value: vars[name],
      type: name.startsWith("NEXT_PUBLIC_") ? "plain" : "encrypted",
      target: ["production", "preview", "development"],
    }),
  });
  console.log(name, res.status, res.status >= 300 ? (await res.text()).slice(0, 160) : "ok");
}
