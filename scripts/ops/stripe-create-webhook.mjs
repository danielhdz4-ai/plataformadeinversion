/**
 * Crea (o reutiliza) el endpoint webhook de Stripe en producción.
 * Requiere STRIPE_SECRET_KEY con permiso WebhookEndpoints (sk_live o rk_live con write).
 *
 * Uso: node scripts/ops/stripe-create-webhook.mjs
 *      node scripts/ops/stripe-create-webhook.mjs --url https://radarinversion.com/api/stripe/webhook
 */
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
/**
 * @typedef {object} StripeWebhookEndpoint
 * @property {string} id
 * @property {string} url
 * @property {string} [secret]
 */

const root = join(dirname(fileURLToPath(import.meta.url)), "../..");
const web = join(root, "apps/web");

function loadEnvFile(path, into) {
  try {
    for (const line of readFileSync(path, "utf8").split(/\r?\n/)) {
      const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
      if (!m) continue;
      let v = m[2].trim().replace(/^["']|["']$/g, "");
      if (v && !v.startsWith("#")) into[m[1]] = v;
    }
  } catch {
    /* */
  }
}

const env = {};
loadEnvFile(join(root, ".env.local"), env);
loadEnvFile(join(web, ".env.local"), env);

const key = env.STRIPE_SECRET_KEY;
if (!key) {
  console.error("Falta STRIPE_SECRET_KEY en apps/web/.env.local");
  process.exit(1);
}

const targetUrl =
  process.argv.includes("--url") && process.argv[process.argv.indexOf("--url") + 1]
    ? process.argv[process.argv.indexOf("--url") + 1]
    : "https://radarinversion.com/api/stripe/webhook";

const events = [
  "checkout.session.completed",
  "customer.subscription.created",
  "customer.subscription.updated",
  "customer.subscription.deleted",
];

async function stripeForm(path, params) {
  const body = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (Array.isArray(v)) {
      for (const item of v) body.append(k, item);
    } else if (v != null) body.append(k, String(v));
  }
  const res = await fetch(`https://api.stripe.com/v1${path}`, {
    method: "POST",
    headers: { authorization: `Bearer ${key}` },
    body,
  });
  const json = await res.json();
  if (json.error) throw new Error(json.error.message || JSON.stringify(json.error));
  return json;
}

const list = await fetch("https://api.stripe.com/v1/webhook_endpoints?limit=100", {
  headers: { authorization: `Bearer ${key}` },
}).then((r) => r.json());

/** @type {StripeWebhookEndpoint | undefined} */
let endpoint = list.data?.find((e) => e.url === targetUrl);

if (!endpoint) {
  endpoint = await stripeForm("/webhook_endpoints", {
    url: targetUrl,
    description: "Radar Inversión — producción",
    "enabled_events[]": events,
    "metadata[app]": "radar-inversion",
  });
  console.log("webhook creado:", endpoint.id);
} else {
  endpoint = await stripeForm(`/webhook_endpoints/${endpoint.id}`, {
    disabled: "false",
    "enabled_events[]": events,
  });
  console.log("webhook existente actualizado:", endpoint.id);
}

const secret = endpoint.secret;
if (!secret) {
  console.error(
    "Stripe no devolvió signing secret (endpoints viejos). Crea uno nuevo en Dashboard o borra y vuelve a ejecutar."
  );
  process.exit(1);
}

const envPath = join(web, ".env.local");
let raw = readFileSync(envPath, "utf8");
if (/^STRIPE_WEBHOOK_SECRET=/m.test(raw)) {
  raw = raw.replace(/^# ?STRIPE_WEBHOOK_SECRET=.*$/gm, "").replace(/^STRIPE_WEBHOOK_SECRET=.*$/m, `STRIPE_WEBHOOK_SECRET=${secret}`);
} else {
  raw += `\nSTRIPE_WEBHOOK_SECRET=${secret}\n`;
}
writeFileSync(envPath, raw);

console.log(
  JSON.stringify({
    ok: true,
    url: endpoint.url,
    id: endpoint.id,
    events,
    webhookSecretPrefix: secret.slice(0, 12) + "…",
    next: "pnpm ops:stripe:vercel:dispatch o añadir STRIPE_WEBHOOK_SECRET en Vercel",
  })
);