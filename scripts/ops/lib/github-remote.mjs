/**
 * Helper común de push con PAT (GH_TOKEN) al repo canónico.
 * Repo canónico: `plataformadeinversion` en la cuenta del PAT (`danielhdz4-ai`).
 * Override: GITHUB_REPOSITORY=owner/repo
 * El PAT vive en `apps/web/.env.local` (único .env.local versionado en .gitignore);
 * la raíz también se consulta por compatibilidad.
 */
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

export const CANONICAL_GITHUB_REPO = "danielhdz4-ai/plataformadeinversion";

export const repoRoot = join(dirname(fileURLToPath(import.meta.url)), "../../..");

export function readGithubToken() {
  const fromEnv = process.env.GH_TOKEN?.trim();
  if (fromEnv) return fromEnv;
  for (const p of [join(repoRoot, ".env.local"), join(repoRoot, "apps/web/.env.local")]) {
    try {
      const raw = readFileSync(p, "utf8");
      const m = raw.match(/^GH_TOKEN=(.+)$/m);
      if (m?.[1]?.trim()) return m[1].trim();
    } catch {
      /* siguiente */
    }
  }
  return null;
}

/**
 * Workflows por API: un PAT sin scope `workflow` no puede pushear
 * `.github/workflows/*` por git. La API solo exige `repo`.
 */
export async function syncWorkflowsByApi(token, repo, { quiet = false } = {}) {
  const { readdirSync } = await import("node:fs");
  const dir = join(repoRoot, ".github", "workflows");
  let files = [];
  try {
    files = readdirSync(dir).filter((f) => f.endsWith(".yml") || f.endsWith(".yaml"));
  } catch {
    return;
  }
  const headers = { Authorization: `Bearer ${token}`, Accept: "application/vnd.github+json" };
  for (const f of files) {
    const rel = `.github/workflows/${f}`;
    const local = spawnSync("git", ["show", `HEAD:${rel}`], { cwd: repoRoot, encoding: "utf8" });
    if (local.status !== 0) continue;
    const existing = await fetch(`https://api.github.com/repos/${repo}/contents/${rel}`, {
      headers,
    })
      .then((r) => (r.ok ? r.json() : null))
      .catch(() => null);
    if (existing?.content && Buffer.from(existing.content, "base64").toString("utf8") === local.stdout) {
      continue;
    }
    const put = await fetch(`https://api.github.com/repos/${repo}/contents/${rel}`, {
      method: "PUT",
      headers: { ...headers, "Content-Type": "application/json" },
      body: JSON.stringify({
        message: `ci: sync ${f}`,
        content: Buffer.from(local.stdout).toString("base64"),
        ...(existing?.sha ? { sha: existing.sha } : {}),
      }),
    });
    if (!quiet || !put.ok) console.log(`workflow ${rel} -> ${put.status}`);
  }
}

export function resolveGithubRepo() {
  if (process.env.GITHUB_REPOSITORY?.trim()) return process.env.GITHUB_REPOSITORY.trim();
  // Derivar owner/repo del remoto origin (el repo vive en danielhdz5-ai, no en la cuenta del PAT).
  const r = spawnSync("git", ["remote", "get-url", "origin"], {
    cwd: repoRoot,
    encoding: "utf8",
    shell: false,
  });
  const url = (r.stdout ?? "").trim();
  const m = url.match(/github\.com[:/]([^/]+)\/([^/.]+?)(?:\.git)?$/i);
  if (m) return `${m[1]}/${m[2]}`;
  return CANONICAL_GITHUB_REPO;
}

/** Remote URL autenticado con PAT, sin exponer el token en logs de git. */
export function authenticatedRemoteUrl(token, repo = resolveGithubRepo()) {
  return `https://x-access-token:${token}@github.com/${repo}.git`;
}
