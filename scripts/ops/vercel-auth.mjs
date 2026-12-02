import { readFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), "../..");

function tokenFromEnvFiles() {
  for (const rel of [".env.local", "apps/web/.env.local"]) {
    try {
      const raw = readFileSync(join(repoRoot, rel), "utf8");
      const m = raw.match(/^VERCEL_TOKEN=(.+)$/m);
      if (m) return m[1].trim().replace(/^["']|["']$/g, "");
    } catch {
      /* */
    }
  }
  return process.env.VERCEL_TOKEN?.trim() || null;
}

/** Añade la credencial de la CLI de Vercel (config.json) a las cabeceras de la API. */
export function addVercelAuth(headers) {
  const fromEnv = tokenFromEnvFiles();
  if (fromEnv) {
    headers.authorization = `Bearer ${fromEnv}`;
    return true;
  }
  const home = process.env.USERPROFILE ?? process.env.HOME ?? "";
  const paths = [
    process.env.VERCEL_CONFIG_DIR,
    `${home}/.local/share/com.vercel.cli/auth.json`,
    `${home}/.local/share/com.vercel.cli/config.json`,
    `${home}/Library/Application Support/com.vercel.cli/config.json`,
    `${home}/AppData/Roaming/com.vercel.cli/Data/auth.json`,
    `${home}/AppData/Roaming/com.vercel.cli/Data/config.json`,
    `${home}/AppData/Roaming/com.vercel.cli/auth.json`,
    `${home}/.vercel/config.json`,
  ].filter(Boolean);
  for (const p of paths) {
    try {
      const cfg = JSON.parse(readFileSync(p, "utf8"));
      if (cfg.token) {
        headers.authorization = `Bearer ${cfg.token}`;
        return true;
      }
    } catch {}
  }
  throw new Error("No se encontró el token de Vercel (login con `vercel login`).");
}
