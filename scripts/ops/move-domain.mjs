/**
 * Mueve radarinversion.com del proyecto antiguo ("plataformadeinversion",
 * sin envs ni producción) al canónico ("web", construido desde la raíz).
 * Uso: node scripts/ops/move-domain.mjs
 */
import { readFileSync } from "node:fs";

const TEAM = "team_rHcVB3GSmR2jYuRDbivWbbHu";
const WEB = "prj_xdn7VWISpdrnwhWZmkACtk7nwFwe";
const OLD = "prj_az4R0dOphlvRXnmHaoXnhU9SOzIP";
const token = JSON.parse(
  readFileSync(process.env.USERPROFILE + "/AppData/Roaming/com.vercel.cli/Data/auth.json", "utf8")
).token;
const call = async (method, path, body) => {
  const r = await fetch(`https://api.vercel.com${path}${path.includes("?") ? "&" : "?"}teamId=${TEAM}`, {
    method,
    headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await r.text();
  let json;
  try {
    json = JSON.parse(text);
  } catch {
    json = { raw: text.slice(0, 160) };
  }
  return { status: r.status, json };
};

// A) Quitar del proyecto antiguo.
for (const n of ["radarinversion.com", "www.radarinversion.com"]) {
  const r = await call("DELETE", `/v9/projects/${OLD}/domains/${n}`);
  console.log("quitar de antiguo", n, r.status, r.json.error?.message ?? "");
}
// B) Añadir al canónico.
for (const n of ["radarinversion.com", "www.radarinversion.com"]) {
  const add = await call("POST", `/v10/projects/${WEB}/domains`, { name: n });
  console.log("añadir a web", n, add.status, add.json.error?.message ?? "");
  const v = await call("POST", `/v9/projects/${WEB}/domains/${n}/verify`);
  console.log("verify", n, v.status, v.json.error?.message ?? JSON.stringify(v.json).slice(0, 120));
}
// C) ¿A qué equipo pertenece el dominio en la cuenta? (por si lo retuvo otro equipo).
const d = await call("GET", `/v5/domains?limit=50`);
console.log(
  "dominios de cuenta:",
  (d.json.domains ?? []).map((x) => `${x.name}(${x.projectId ?? "sin proyecto"})`).join(", ") || d.json.error?.message
);
