import { readFileSync } from "node:fs";
import { request } from "node:https";
import { addVercelAuth } from "./vercel-auth.mjs";

const teamId = "team_yN8gR7wkkLDI7h8dXU4M3kQc";
const project = "radar-build-mirror";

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

const proj = await call("GET", `/v9/projects/${project}?teamId=${teamId}`);
const j = JSON.parse(proj.body);
console.log("project:", proj.status, JSON.stringify({ id: j.id, rootDirectory: j.rootDirectory, framework: j.framework }));

const files = await call("GET", `/v6/deployments?teamId=${teamId}&projectId=${j.id}&limit=1`);
console.log("latest deployments:", files.body.slice(0, 200));
