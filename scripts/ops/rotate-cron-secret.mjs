/**
 * Genera un CRON_SECRET nuevo (o reutiliza el de Vercel), lo publica en Vercel
 * (production + preview) y en GitHub Actions, imprime el valor y comprueba el
 * endpoint de alertas en producción.
 *
 * Uso: node scripts/ops/rotate-cron-secret.mjs [--reuse]
 */
import { execSync, execFileSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { readFileSync, writeFileSync, existsSync, unlinkSync } from "node:fs";

const bin = process.platform === "win32" ? "vercel.cmd" : "vercel";
let value = "";

if (process.argv.includes("--reuse")) {
  try {
    execSync(`${bin} env pull .env.cron.tmp --environment production --yes`, { stdio: "ignore" });
    value = (/^CRON_SECRET=(.*)$/m.exec(readFileSync(".env.cron.tmp", "utf8"))?.[1] ?? "")
      .trim()
      .replace(/^"|"$/g, "");
    unlinkSync(".env.cron.tmp");
  } catch {
    /* se genera nuevo */
  }
}

if (!value) {
  value = randomBytes(24).toString("hex");
  for (const envName of ["production", "preview"]) {
    try {
      execSync(`${bin} env rm CRON_SECRET ${envName} --yes`, { stdio: "ignore" });
    } catch {
      /* no existía */
    }
    execSync(`${bin} env add CRON_SECRET ${envName} --force --value "${value}"`, { stdio: "ignore" });
    console.log("vercel", envName, "ok");
  }
}

try {
  execFileSync("gh", ["secret", "set", "CRON_SECRET", "-R", "danielhdz4-ai/plataformadeinversion"], {
    input: value,
  });
  console.log("github secret ok");
} catch (e) {
  console.warn("github secret fallo:", String(e.message).slice(0, 300));
}

// Comprobación rápida contra producción.
const res = await fetch("https://radarinversion.com/api/cron/alerts?freq=daily", {
  headers: { authorization: `Bearer ${value}` },
});
console.log("check prod:", res.status, (await res.text()).slice(0, 200));

if (existsSync(".env.local")) writeFileSync(".cron.out", value);
console.log("CRON_SECRET=" + value);
