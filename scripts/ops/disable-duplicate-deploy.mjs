import fs from "node:fs";

function readEnv(path) {
  if (!fs.existsSync(path)) return {};
  return Object.fromEntries(
    fs
      .readFileSync(path, "utf8")
      .split(/\r?\n/)
      .filter((l) => l.includes("=") && !l.trim().startsWith("#"))
      .map((l) => [l.slice(0, l.indexOf("=")).trim(), l.slice(l.indexOf("=") + 1).trim().replace(/^['"]|['"]$/g, "")])
  );
}

const env = { ...readEnv(".env.production.local"), ...readEnv(".env.local") };

const token = env.GH_TOKEN || env.GITHUB_WORKFLOW_TOKEN;
const repo = "danielhdz4-ai/plataformadeinversion";

async function gh(path, init = {}) {
  const r = await fetch(`https://api.github.com${path}`, {
    ...init,
    headers: {
      authorization: `Bearer ${token}`,
      accept: "application/vnd.github+json",
      "content-type": "application/json",
      ...(init.headers || {}),
    },
  });
  const text = await r.text();
  return { status: r.status, body: text ? JSON.parse(text) : null };
}

const runs = await gh(`/repos/${repo}/actions/runs?per_page=30`);
const deploys = (runs.body.workflow_runs || []).filter((r) => r.name === "Deploy production");
console.log(`Total Deploy production runs (últimos 30 runs): ${deploys.length}`);
for (const r of deploys.slice(0, 10)) {
  console.log(
    r.created_at,
    r.event,
    r.conclusion ?? r.status,
    r.head_sha.slice(0, 7),
    r.display_title.slice(0, 60)
  );
}

// Borra los runs de Deploy production (no los de CI).
for (const r of deploys) {
  const d = await gh(`/repos/${repo}/actions/runs/${r.id}`, { method: "DELETE" });
  console.log("delete", r.id, d.status);
}

// Desactiva el disparador automático (workflow_run) dejando solo workflow_dispatch.
const file = "deploy-production.yml";
const current = await gh(`/repos/${repo}/contents/.github/workflows/${file}?ref=main`);
if (current.status !== 200) {
  console.log("no se pudo leer el workflow", current.status);
  process.exit(1);
}
const raw = Buffer.from(current.body.content, "base64").toString("utf8");
const patched = raw.replace(
  /on:\n  workflow_run:\n(?:    .*\n)+/,
  `on:\n  # Desactivado el disparo automático: Vercel ya despliega desde GitHub.\n  # Este workflow generaba un segundo deploy en paralelo por cada push.\n`
);
if (patched === raw) {
  console.log("no se encontró el bloque workflow_run");
} else {
  const put = await gh(`/repos/${repo}/contents/.github/workflows/${file}`, {
    method: "PUT",
    body: JSON.stringify({
      message: "ci(deploy): dejar de duplicar despliegues en Vercel (solo manual)",
      content: Buffer.from(patched, "utf8").toString("base64"),
      sha: current.body.sha,
      branch: "main",
    }),
  });
  console.log("put workflow", put.status, put.body?.commit?.sha?.slice(0, 7));
}
