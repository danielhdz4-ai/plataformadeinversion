#!/usr/bin/env node
/**
 * Silencia el repo legado danielhdz-ai/plataformadeinversion (no el canónico danielhdz4-ai).
 *
 * Causa típica de correos "Run failed at startup · No jobs were run":
 * workflow fantasma path `BuildFailed` (id 387541494), estado deleted, con cron huérfano.
 *
 * Requiere gh autenticado como dueño del repo (normalmente cuenta danielhdz-ai):
 *   gh auth login
 *   node scripts/ops/legacy-github-silence-danielhdz-ai.mjs
 */
import { spawnSync } from "node:child_process";

const LEGACY = "danielhdz-ai/plataformadeinversion";
const GHOST_WORKFLOW_ID = 387541494;

function gh(args) {
  const r = spawnSync("gh", args, { encoding: "utf8", shell: false });
  if (r.status !== 0) {
    console.error((r.stderr || r.stdout || "").trim());
    process.exit(r.status ?? 1);
  }
  return (r.stdout || "").trim();
}

const who = gh(["api", "user", "--jq", ".login"]);
console.log("GitHub CLI como:", who);

if (who !== "danielhdz-ai" && who !== "danielhdz4-ai") {
  console.warn(
    "Aviso: el PAT activo no es danielhdz-ai. Si el repo legado no es tuyo, usa `gh auth login` con la cuenta correcta."
  );
}

console.log("Desactivando Actions en", LEGACY, "…");
gh([
  "api",
  "-X",
  "PUT",
  `repos/${LEGACY}/actions/permissions`,
  "-f",
  "enabled=false",
]);
console.log("OK — Actions desactivadas en repo legado.");

console.log("Eliminando workflow fantasma BuildFailed (id", GHOST_WORKFLOW_ID, ")…");
const del = spawnSync(
  "gh",
  ["api", "-X", "DELETE", `repos/${LEGACY}/actions/workflows/${GHOST_WORKFLOW_ID}`],
  { encoding: "utf8", shell: false }
);
if (del.status === 0 || (del.stderr || "").includes("204")) {
  console.log("OK — workflow eliminado o ya no existía.");
} else {
  console.warn("No se pudo DELETE workflow:", (del.stderr || del.stdout || "").trim());
}

console.log("\nRecomendado además en github.com:");
console.log("  • Repo legado → Settings → Archive repository (solo lectura, sin cron).");
console.log("  • Tu perfil → Watching → dejar de vigilar danielhdz-ai/plataformadeinversion.");
console.log("  • Producción solo en danielhdz4-ai/plataformadeinversion (ver docs/INFRA-CUENTA.md).");