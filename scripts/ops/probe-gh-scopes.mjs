// ¿Alguna cuenta de `gh` tiene un token con scope `workflow` para este repo?
import { spawnSync } from "node:child_process";

const users = ["danielhdz5-ai", "danielhdz4-ai", "danielhdz3-ai", "danielhdz2-ai", "danielhdz-ai", "nuevahabitat-ai"];
for (const user of users) {
  const r = spawnSync("gh", ["auth", "token", "--user", user], { encoding: "utf8" });
  const token = (r.stdout ?? "").trim();
  if (!token) {
    console.log(`${user.padEnd(18)} sin token`);
    continue;
  }
  let login = "?";
  let scopes = "";
  try {
    const res = await fetch("https://api.github.com/user", {
      headers: { Authorization: `Bearer ${token}` },
    });
    login = (await res.json()).login;
    scopes = res.headers.get("x-oauth-scopes") ?? "";
  } catch {}
  console.log(`${user.padEnd(18)} token=${token.slice(0, 4)}…${token.slice(-4)} login=${login} scopes=${scopes}`);
}
