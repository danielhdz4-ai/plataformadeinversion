#!/usr/bin/env node
/**
 * Dispara repository_dispatch (el token de integración del agente suele tener permiso).
 * Uso: node scripts/ops/dispatch-repo-event.mjs seo-launch-off
 */
import { spawnSync } from "node:child_process";
import { readGithubToken } from "./lib/github-remote.mjs";

const event = process.argv[2];
if (!event) {
  console.error("Uso: dispatch-repo-event.mjs <event_type> [json_payload]");
  process.exit(1);
}
let payload = {};
if (process.argv[3]) {
  try {
    payload = JSON.parse(process.argv[3]);
  } catch {
    console.error("payload JSON inválido");
    process.exit(1);
  }
}

const repo = process.env.GITHUB_REPOSITORY ?? "danielhdz4-ai/plataformadeinversion";
const token =
  process.env.GH_TOKEN?.trim() ||
  readGithubToken() ||
  spawnSync("gh", ["auth", "token"], { encoding: "utf8" }).stdout?.trim();

if (!token) {
  console.error("Sin GH_TOKEN");
  process.exit(1);
}

const body = JSON.stringify({ event_type: event, client_payload: payload });
const r = spawnSync(
  "curl",
  [
    "-sS",
    "-w",
    "\n%{http_code}",
    "-X",
    "POST",
    "-H",
    "Accept: application/vnd.github+json",
    "-H",
    `Authorization: Bearer ${token}`,
    `https://api.github.com/repos/${repo}/dispatches`,
    "-d",
    body,
  ],
  { encoding: "utf8" }
);

const lines = (r.stdout || "").trim().split("\n");
const code = lines.pop();
const text = lines.join("\n");
console.log(JSON.stringify({ event, repo, http: code, body: text.slice(0, 300) }));
process.exit(code === "204" ? 0 : 1);