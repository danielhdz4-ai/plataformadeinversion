/**
 * Envía un digest de alertas desde local (no depende del cron de Vercel).
 * Usa el service role + Resend de .env.local y las mismas plantillas que producción
 * (se importan con tsx sobre apps/web).
 *
 * Uso:
 *   node scripts/jobs/alerts-digest.mjs --freq=daily [--id=<uuid>] [--dry]
 */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

function loadEnv() {
  for (const f of [".env.local", "apps/web/.env.local"]) {
    try {
      const txt = readFileSync(resolve(process.cwd(), f), "utf8");
      for (const line of txt.split(/\r?\n/)) {
        const m = /^([A-Z0-9_]+)=(.*)$/.exec(line.trim());
        if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
      }
    } catch {
      /* fichero ausente */
    }
  }
}
loadEnv();

const args = process.argv.slice(2);
const freq = (args.find((a) => a.startsWith("--freq="))?.split("=")[1] ?? "daily").split(",");
const onlyId = args.find((a) => a.startsWith("--id="))?.split("=")[1] ?? null;
const dry = args.includes("--dry");
const reset = args.includes("--reset");

if (reset && onlyId) {
  const { createAdminClient } = await import(new URL("../../apps/web/lib/supabase/admin.ts", import.meta.url).href);
  const admin = createAdminClient();
  const { error } = await admin.from("alert_subscriptions").update({ last_listing_ids: [] }).eq("id", onlyId);
  console.log(error ? `[alerts] reset falló: ${error.message}` : "[alerts] memoria de enviados reseteada");
}

const { fetchActiveSubscriptions, sendAlertDigest } = await import(new URL("../../apps/web/lib/email/alerts.ts", import.meta.url).href);

const subsAll = await fetchActiveSubscriptions(freq);
const subs = onlyId ? subsAll.filter((s) => s.id === onlyId) : subsAll;
console.log(`[alerts] ${subs.length} suscripciones (${freq.join(", ")})`);
if (dry) process.exit(0);

let sent = 0;
for (const sub of subs) {
  try {
    sent += await sendAlertDigest(sub, { batch: `local-${new Date().toISOString()}` });
  } catch (e) {
    console.error(`[alerts] fallo ${sub.email}:`, e instanceof Error ? e.message : e);
  }
}
console.log(`[alerts] digests enviados: ${sent}`);
