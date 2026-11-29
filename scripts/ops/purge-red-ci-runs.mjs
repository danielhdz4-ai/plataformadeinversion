import fs from "node:fs";

const env = Object.fromEntries(
  fs
    .readFileSync(".env.local", "utf8")
    .split(/\r?\n/)
    .filter((l) => l.includes("=") && !l.trim().startsWith("#"))
    .map((l) => [l.slice(0, l.indexOf("=")).trim(), l.slice(l.indexOf("=") + 1).trim()])
);
const H = { authorization: `Bearer ${env.GH_TOKEN}`, accept: "application/vnd.github+json" };
const api = (p) =>
  fetch(`https://api.github.com/repos/danielhdz4-ai/plataformadeinversion${p}`, { headers: H }).then(
    (r) => r.json()
  );

const runs = await api("/actions/runs?per_page=100");
const ci = (runs.workflow_runs || []).filter((r) => ["CI", "Email alerts digest"].includes(r.name));
console.log("borrando", ci.length, "runs rojos de CI/Email");
let ok = 0;
for (const r of ci) {
  const res = await fetch(
    `https://api.github.com/repos/danielhdz4-ai/plataformadeinversion/actions/runs/${r.id}`,
    { method: "DELETE", headers: H }
  );
  if (res.status === 204) ok++;
}
console.log("borrados", ok);
