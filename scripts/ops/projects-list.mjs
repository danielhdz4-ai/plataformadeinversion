import { readFileSync } from "node:fs";

const token = JSON.parse(
  readFileSync(process.env.USERPROFILE + "/AppData/Roaming/com.vercel.cli/Data/auth.json", "utf8")
).token;

const teams = await (await fetch("https://api.vercel.com/v2/teams", { headers: { authorization: `Bearer ${token}` } })).json();
for (const t of teams.teams ?? []) {
  const res = await fetch(`https://api.vercel.com/v9/projects?teamId=${t.id}&limit=50`, {
    headers: { authorization: `Bearer ${token}` },
  });
  const j = await res.json();
  console.log(`\n== ${t.slug} (${t.id}) ==`);
  for (const p of j.projects ?? []) {
    console.log(
      `${p.name} | id=${p.id} | root=${p.rootDirectory ?? "-"} | install=${p.installCommand ?? "-"} | link=${p.link ? p.link.repo : "-"}`
    );
  }
  if (j.error) console.log("error:", JSON.stringify(j.error));
}
