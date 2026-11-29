import { spawn } from "node:child_process";
import { readFileSync } from "node:fs";
import { request } from "node:https";
import { addVercelAuth } from "./vercel-auth.mjs";

const teamId = "team_yN8gR7wkkLDI7h8dXU4M3kQc";

function call(method, path, body) {
  return new Promise((resolve, reject) => {
    const headers = {};
    if (body) {
      headers["content-type"] = "application/json";
      headers["content-length"] = Buffer.byteLength(body);
    }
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
  return new Promise((resolve) => {
    const c = spawn(cmd, args, { stdio: ["ignore", "pipe", "pipe"], shell: process.platform === "win32" });
    let out = "";
    c.stdout.on("data", (d) => (out += d));
    c.stderr.on("data", (d) => (out += d));
    c.on("close", () => resolve(out));
  });
}

const res = await call("GET", `/v9/projects/plataformadeinversion?teamId=${teamId}`);
console.log("API GET project:", res.status, res.body.slice(0, 300));

// Limpia lo que dejó la CLI cuando intentó crear el proyecto con --cwd.
const stray = await call("GET", `/v9/projects/.deploy-tree?teamId=${teamId}`);
console.log("stray .deploy-tree:", stray.status);
if (stray.status === 200) {
  const id = JSON.parse(stray.body).id;
  console.log("borrando:", (await call("DELETE", `/v9/projects/${id}?teamId=${teamId}`)).status);
}

// Auditoría: ¿qué remoto tiene la CLI?
const git = await call("GET", `/v9/projects/plataformadeinversion?teamId=${teamId}`);
const p = JSON.parse(git.body);
console.log("linked repo:", JSON.stringify(p.link ?? null));

// ¿Qué dice el CLI con verbose?
const cli = process.platform === "win32" ? "vercel.cmd" : "vercel";
const out = await sh(`"${cli}"`, ["deploy", "--cwd", ".deploy-tree", "--yes", "--debug"]);
const lines = out.split(/\r?\n/);
console.log(lines.filter((l) => /rootDirectory|project|error|Invalid/i.test(l)).slice(0, 12).join("\n"));
