import { spawn } from "node:child_process";
import { readFileSync, writeFileSync, mkdirSync, rmSync } from "node:fs";
import { join } from "node:path";
import { request } from "node:https";
import { addVercelAuth } from "./vercel-auth.mjs";

const teamId = "team_yN8gR7wkkLDI7h8dXU4M3kQc";
const PROJECT = "plataformadeinversion";
const MIRROR = "radar-build-mirror";
const MIRROR_ID = "prj_a6IT1AI8sCoztLqteOOPMQx7xNkl";
const MIRROR_FILES = ".mirror-files";

function api(method, path, body) {
  return new Promise((resolve, reject) => {
    const headers = { "content-type": "application/json", "content-length": Buffer.byteLength(body ?? "") };
    addVercelAuth(headers);
    const req = request({ hostname: "api.vercel.com", path, method, headers }, (res) => {
      let d = "";
      res.on("data", (c) => (d += c));
      res.on("end", () => resolve({ status: res.statusCode, body: d }));
    });
    req.on("error", reject);
    req.end(body ?? "");
  });
}

function sh(cmd, args) {
  return new Promise((resolve, reject) => {
    const c = spawn(cmd, args, { stdio: ["ignore", "pipe", "pipe"], shell: process.platform === "win32" });
    let out = "";
    c.stdout.on("data", (d) => (out += d));
    c.stderr.on("data", (d) => (out += d));
    c.on("close", (code) => (code === 0 ? resolve(out) : reject(new Error(out.slice(-3000)))));
    c.on("error", reject);
  });
}

// 1) Árbol del commit actual (respetando .gitignore) → carpeta temporal.
await sh("git", ["archive", "--format=tar", "-o", ".vercel-src.tar", "HEAD"]);
const tar = readFileSync(".vercel-src.tar");
(await import("node:fs")).unlinkSync(".vercel-src.tar");
const outDir = ".deploy-tree";
rmSync(outDir, { recursive: true, force: true });
let count = 0;
let off = 0;
while (off + 512 <= tar.length) {
  const h = tar.subarray(off, off + 512);
  if (h.every((b) => b === 0)) break;
  const name = h.subarray(0, 100).toString().replace(/\0.*$/, "");
  const size = parseInt(h.subarray(124, 136).toString().replace(/\0.*$/, "").trim(), 8) || 0;
  if ((h.subarray(156, 157).toString() || "0") === "0") {
    const p = join(outDir, name);
    mkdirSync(join(p, ".."), { recursive: true });
    writeFileSync(p, tar.subarray(off + 512, off + 512 + size));
    count++;
  }
  off += 512 + Math.ceil(size / 512) * 512;
}
// Ficheros ya copiados en pasos anteriores; solo se añade/asegura el vercel.json raíz.
writeFileSync(
  join(outDir, "vercel.json"),
  '{ "framework": "nextjs", "installCommand": "cd ../.. && pnpm install", "buildCommand": "cd ../.. && pnpm --filter @pi/roi-engine build && pnpm --filter @pi/web build" }\n'
);
console.log("tree:", count, "ficheros");

// 2) Proyecto espejo (idempotente): la CLI sube en multipart, que Vercel sí expande.
let mirror = await fetch(`https://api.vercel.com/v9/projects/${MIRROR}?teamId=${teamId}`, {
  headers: (() => {
    const h = {};
    addVercelAuth(h);
    return h;
  })(),
});
if (!mirror.ok) {
  const created = await api("POST", `/v11/projects?teamId=${teamId}`, JSON.stringify({ name: MIRROR, framework: "nextjs" }));
  console.log("mirror creado:", created.status);
}

// La CLI sube el deployment al proyecto enlazado en la carpeta: enlazamos el espejo
// (y garantizamos que no herede un directorio raíz de otro proyecto).
await sh(`"${process.platform === "win32" ? "vercel.cmd" : "vercel"}"`, [
  "link",
  "--yes",
  "--project",
  MIRROR,
  "--scope",
  "danielhdz5-ai",
  "--cwd",
  outDir,
]);

// El vercel.json del espejo debe ser explícito: sin él hereda el "rootDirectory"
// guardado en el proyecto (lo rechaza el validador de la CLI).
writeFileSync(
  join(outDir, "vercel.json"),
  JSON.stringify({ framework: "nextjs", installCommand: "cd ../.. && pnpm install", buildCommand: "cd ../.. && pnpm --filter @pi/roi-engine build && pnpm --filter @pi/web build" }, null, 2) + "\n"
);
writeFileSync(
  join(outDir, ".vercel", "project.json"),
  JSON.stringify({ projectId: "prj_a6IT1AI8sCoztLqteOOPMQx7xNkl", orgId: teamId, projectName: MIRROR })
);

// 3b) Saneado del proyecto espejo: sin directorio raíz y vercel.json vacío (la CLI
// valida el JSON del proyecto, no solo el del árbol).
await api("PATCH", `/v9/projects/${MIRROR_ID}?teamId=${teamId}`, JSON.stringify({ rootDirectory: null }));
const cleanCfg = JSON.stringify({ framework: "nextjs", installCommand: "cd ../.. && pnpm install", buildCommand: "cd ../.. && pnpm --filter @pi/roi-engine build && pnpm --filter @pi/web build" });
console.log("PUT vercel.json:", (await api("PUT", `/v1/projects/${MIRROR_ID}/files/vercel.json?teamId=${teamId}`, cleanCfg)).status);

// 3) Deploy del árbol al espejo usando la CLI.
const cli = process.platform === "win32" ? "vercel.cmd" : "vercel";
const out = await sh(`"${cli}"`, [`deploy`, `--prod`, `--yes`, `--cwd`, outDir, `--force`]).catch((e) => {
  console.error("cli:", e.message);
  return "";
});
console.log(out.split(/\r?\n/).filter(Boolean).slice(-6).join("\n"));
const dpl = /https:\/\/radar-build-mirror-[a-z0-9]+-[a-z0-9-]+\.vercel\.app/.exec(out);
console.log("deployment:", dpl?.[0] ?? "no detectado");
writeFileSync(".mirror.tmp", dpl?.[0] ?? "");
