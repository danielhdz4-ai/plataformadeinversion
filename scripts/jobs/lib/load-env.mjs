import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "../../..");

/** Carga `.env.local`, `apps/web/.env.local` y `/tmp/vercel-prod.env` sin pisar claves ya definidas. */
export function loadJobEnv() {
  const paths = [
    join(root, ".env.local"),
    join(root, "apps/web/.env.local"),
    "/tmp/vercel-prod.env",
  ];
  for (const path of paths) {
    try {
      for (const line of readFileSync(path, "utf8").split(/\r?\n/)) {
        const t = line.trim();
        if (!t || t.startsWith("#")) continue;
        const i = t.indexOf("=");
        if (i <= 0) continue;
        const k = t.slice(0, i).trim();
        if (process.env[k]) continue;
        let v = t.slice(i + 1).trim();
        if (
          (v.startsWith('"') && v.endsWith('"')) ||
          (v.startsWith("'") && v.endsWith("'"))
        ) {
          v = v.slice(1, -1);
        }
        if (v === "[SENSITIVE]" || v.includes("VERCEL_")) continue;
        process.env[k] = v;
      }
    } catch {
      /* optional file */
    }
  }
  if (!process.env.SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_URL) {
    process.env.SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
  }
}