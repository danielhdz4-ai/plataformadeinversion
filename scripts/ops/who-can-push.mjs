import { execSync } from "node:child_process";
import { readFileSync } from "node:fs";

const t3 = execSync("gh auth token --user danielhdz3-ai", { encoding: "utf8" }).trim();
const t4 = readFileSync("apps/web/.env.local", "utf8").match(/^GH_TOKEN=(.*)$/m)[1].trim();

const call = async (tok, path) => {
  const r = await fetch(`https://api.github.com${path}`, {
    headers: { Authorization: `Bearer ${tok}`, Accept: "application/vnd.github+json", "User-Agent": "ops" },
  });
  return { status: r.status, body: await r.text() };
};

for (const [name, tok] of [["danielhdz3-ai", t3], ["danielhdz4-ai", t4]]) {
  const me = await call(tok, "/user");
  const m = JSON.parse(me.body);
  console.log(`\n${name}: login=${m.login} type=${m.type}`);
  const orgs = JSON.parse((await call(tok, "/user/orgs")).body ?? "[]");
  console.log("  orgs:", orgs.map((o) => o.login).join(",") || "ninguna");
  const repos = await call(tok, "/user/repos?per_page=100&affiliation=owner,collaborator,organization_member");
  const list = JSON.parse(repos.body ?? "[]");
  console.log("  repos:", list.map((r) => `${r.full_name}(${r.permissions.push ? "push" : "ro"})`).slice(0, 10).join(", "));
}
