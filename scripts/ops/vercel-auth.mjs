import { readFileSync } from "node:fs";

/** Añade la credencial de la CLI de Vercel (config.json) a las cabeceras de la API. */
export function addVercelAuth(headers) {
  const home = process.env.USERPROFILE ?? process.env.HOME ?? "";
  const paths = [
    process.env.VERCEL_CONFIG_DIR,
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
