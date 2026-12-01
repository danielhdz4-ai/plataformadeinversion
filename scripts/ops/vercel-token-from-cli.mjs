/**
 * Lee el token de la sesión `vercel login` y lo añade a apps/web/.env.local (gitignore).
 * Uso: vercel login → danielhdz4-ai, luego node scripts/ops/vercel-token-from-cli.mjs
 */
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

const paths = [
  join(homedir(), ".local/share/com.vercel.cli/config.json"),
  join(homedir(), "Library/Application Support/com.vercel.cli/config.json"),
  join(homedir(), "AppData/Roaming/com.vercel.cli/Data/auth.json"),
].filter(existsSync);

let token = null;
for (const p of paths) {
  try {
    const cfg = JSON.parse(readFileSync(p, "utf8"));
    if (cfg.token) {
      token = cfg.token;
      break;
    }
  } catch {
    /* */
  }
}
if (!token) {
  console.error("No hay token; ejecuta `vercel login` como danielhdz4-ai.");
  process.exit(1);
}

const envPath = join(process.cwd(), "apps/web/.env.local");
let raw = readFileSync(envPath, "utf8");
if (/^VERCEL_TOKEN=/m.test(raw)) {
  raw = raw.replace(/^VERCEL_TOKEN=.*$/m, `VERCEL_TOKEN=${token}`);
} else {
  raw += `\nVERCEL_TOKEN=${token}\n`;
}
writeFileSync(envPath, raw);
console.log(JSON.stringify({ ok: true, vercelTokenChars: token.length }));