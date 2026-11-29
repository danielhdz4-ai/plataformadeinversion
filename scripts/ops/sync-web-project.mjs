/**
 * Sincroniza variables de entorno del proyecto canónico de Vercel
 * (danielhdz4-ais-projects / "web") y apunta radarinversion.com a él.
 *
 * Uso: node scripts/ops/sync-web-project.mjs
 */
import { readFileSync } from "node:fs";

const TEAM = "team_rHcVB3GSmR2jYuRDbivWbbHu";
const WEB = "prj_xdn7VWISpdrnwhWZmkACtk7nwFwe";
const OLD = "prj_az4R0dOphlvRXnmHaoXnhU9SOzIP";
const token = JSON.parse(
  readFileSync(process.env.USERPROFILE + "/AppData/Roaming/com.vercel.cli/Data/auth.json", "utf8")
).token;

const api = async (method, path, body) => {
  const r = await fetch(`https://api.vercel.com${path}${path.includes("?") ? "&" : "?"}teamId=${TEAM}`, {
    method,
    headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await r.text();
  try {
    return { status: r.status, json: JSON.parse(text) };
  } catch {
    return { status: r.status, json: { raw: text.slice(0, 200) } };
  }
};

// 1) Copiar envs del proyecto antiguo (deduplicando).
const old = await api("GET", `/v9/projects/${OLD}`);
const envs = new Map();
for (const e of old.json.env ?? []) envs.set(e.key, e);
const existing = new Set((await api("GET", `/v9/projects/${WEB}`)).json.env?.map((e) => e.key) ?? []);
let n = 0;
for (const [key, e] of envs) {
  if (existing.has(key)) continue;
  const r = await api("POST", `/v10/projects/${WEB}/env?upsert=true`, {
    key,
    value: e.value,
    type: e.type,
    target: e.target ?? ["production", "preview"],
  });
  console.log("env", key, r.status);
  n++;
}
console.log(`envs copiadas: ${n}`);

// 2) Dominio de producción: radarinversion.com (+ www).
const domains = await api("GET", `/v9/projects/${WEB}/domains`);
const have = new Set((domains.json.domains ?? []).map((d) => d.name));
for (const name of ["radarinversion.com", "www.radarinversion.com"]) {
  if (have.has(name)) {
    console.log("dominio ya presente", name);
    continue;
  }
  const r = await api("POST", `/v10/projects/${WEB}/domains`, { name, gitBranch: null });
  console.log("dominio", name, r.status, r.json.error?.message ?? "");
}
