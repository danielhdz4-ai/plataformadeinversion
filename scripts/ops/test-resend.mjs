/**
 * Smoke test Resend (lee .env.local sin imprimir secretos).
 * Uso: node scripts/ops/test-resend.mjs [email-destino]
 */
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "../..");
const web = join(root, "apps/web");

function load(path) {
  const out = {};
  try {
    for (const line of readFileSync(path, "utf8").split(/\r?\n/)) {
      const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
      if (!m) continue;
      out[m[1]] = m[2].trim().replace(/^["']|["']$/g, "");
    }
  } catch {
    /* */
  }
  return out;
}

const env = { ...load(join(root, ".env.local")), ...load(join(web, ".env.local")) };
const key = env.RESEND_API_KEY;
const from = env.EMAIL_FROM ?? "Radar Inversión <alertas@radarinversion.com>";
const to =
  process.argv[2]?.trim() || env.OPS_ALERT_EMAIL || env.CONTACT_TO_EMAIL || "info@radarinversion.com";

if (!key) {
  console.error(JSON.stringify({ ok: false, error: "RESEND_API_KEY missing" }));
  process.exit(1);
}
if (!to) {
  console.error(JSON.stringify({ ok: false, error: "no destination email" }));
  process.exit(1);
}

const res = await fetch("https://api.resend.com/emails", {
  method: "POST",
  headers: {
    Authorization: `Bearer ${key}`,
    "Content-Type": "application/json",
  },
  body: JSON.stringify({
    from,
    to: [to],
    subject: "Radar Inversión — prueba Resend",
    html: "<p>Prueba de cableado Resend desde scripts/ops/test-resend.mjs</p>",
  }),
});

const body = await res.text();
console.log(
  JSON.stringify({
    ok: res.ok,
    status: res.status,
    to,
    fromConfigured: Boolean(from),
    body: res.ok ? "sent" : body.slice(0, 200),
  })
);
process.exit(res.ok ? 0 : 1);