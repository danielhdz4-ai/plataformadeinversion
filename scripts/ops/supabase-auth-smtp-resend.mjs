/**
 * Configura Supabase Auth: SMTP Resend + plantillas HTML de marca.
 *
 * Requiere en .env.local (gitignored):
 *   SUPABASE_ACCESS_TOKEN=sbp_...
 *   RESEND_API_KEY=re_...
 *   EMAIL_FROM=Radar Inversión <alertas@radarinversion.com>
 *
 * Uso:
 *   node scripts/ops/supabase-auth-smtp-resend.mjs --dry-run
 *   node scripts/ops/supabase-auth-smtp-resend.mjs --apply
 */
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { parseEmailFrom, supabaseAuthMailerTemplates } from "./lib/supabase-auth-email-templates.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "../..");

function loadEnv(path) {
  const out = {};
  try {
    for (const line of readFileSync(path, "utf8").split(/\r?\n/)) {
      const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
      if (!m) continue;
      let v = m[2].trim();
      if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) {
        v = v.slice(1, -1);
      }
      out[m[1]] = v;
    }
  } catch {
    /* */
  }
  return out;
}

const env = {
  ...loadEnv(join(root, ".env.local")),
  ...loadEnv(join(root, "apps/web/.env.local")),
  ...Object.fromEntries(
    ["SUPABASE_ACCESS_TOKEN", "RESEND_API_KEY", "EMAIL_FROM", "NEXT_PUBLIC_SITE_URL", "SUPABASE_PROJECT_REF"]
      .map((k) => [k, process.env[k]])
      .filter(([, v]) => v != null && String(v).trim() !== ""),
  ),
};
const PROJECT_REF = (env.SUPABASE_PROJECT_REF ?? "bwxyskymbgyaidhubhnt").trim();
const apply = process.argv.includes("--apply");
const dryRun = process.argv.includes("--dry-run") || !apply;

const token = env.SUPABASE_ACCESS_TOKEN?.trim();
const resendKey = env.RESEND_API_KEY?.trim();
const siteUrl = (env.NEXT_PUBLIC_SITE_URL ?? "https://radarinversion.com").trim();
const { senderName } = parseEmailFrom(env.EMAIL_FROM);
const smtpAdmin =
  env.SMTP_ADMIN_EMAIL?.trim() ||
  env.CONTACT_TO_EMAIL?.trim() ||
  env.OPS_ALERT_EMAIL?.trim() ||
  "info@radarinversion.com";

if (!token) {
  console.error(
    JSON.stringify({
      ok: false,
      error: "Falta SUPABASE_ACCESS_TOKEN",
      hint: "Supabase → Account → Access Tokens",
    }),
  );
  process.exit(1);
}
if (!resendKey) {
  console.error(JSON.stringify({ ok: false, error: "Falta RESEND_API_KEY" }));
  process.exit(1);
}

const templates = supabaseAuthMailerTemplates(siteUrl);

const payload = {
  external_email_enabled: true,
  mailer_secure_email_change_enabled: true,
  mailer_autoconfirm: true,
  smtp_admin_email: smtpAdmin,
  smtp_sender_name: senderName,
  smtp_host: "smtp.resend.com",
  smtp_port: "587",
  smtp_user: "resend",
  smtp_pass: resendKey,
  site_url: siteUrl,
  ...templates,
};

const headers = {
  Authorization: `Bearer ${token}`,
  "Content-Type": "application/json",
};

if (dryRun) {
  const safe = {
    ...payload,
    smtp_pass: "[REDACTED]",
    mailer_templates_confirmation_content: `[html ${payload.mailer_templates_confirmation_content.length} chars]`,
  };
  for (const k of Object.keys(safe)) {
    if (k.startsWith("mailer_templates_") && k.endsWith("_content") && k !== "mailer_templates_confirmation_content") {
      safe[k] = `[html ${String(payload[k]).length} chars]`;
    }
  }
  console.log(
    JSON.stringify(
      {
        ok: true,
        dryRun: true,
        projectRef: PROJECT_REF,
        smtp: { host: payload.smtp_host, port: payload.smtp_port, smtpAdmin, senderName },
        templateSubjects: Object.fromEntries(
          Object.entries(payload).filter(([k]) => k.startsWith("mailer_subjects_")),
        ),
        hint: "Repite con --apply para escribir en Supabase",
      },
      null,
      2,
    ),
  );
  process.exit(0);
}

const getRes = await fetch(`https://api.supabase.com/v1/projects/${PROJECT_REF}/config/auth`, { headers });
if (!getRes.ok) {
  const body = await getRes.text();
  console.error(JSON.stringify({ ok: false, step: "get", status: getRes.status, body: body.slice(0, 300) }));
  process.exit(1);
}

const patchRes = await fetch(`https://api.supabase.com/v1/projects/${PROJECT_REF}/config/auth`, {
  method: "PATCH",
  headers,
  body: JSON.stringify(payload),
});

const patchBody = await patchRes.text();
if (!patchRes.ok) {
  console.error(
    JSON.stringify({
      ok: false,
      step: "patch",
      status: patchRes.status,
      body: patchBody.slice(0, 500),
    }),
  );
  process.exit(1);
}

console.log(
  JSON.stringify({
    ok: true,
    projectRef: PROJECT_REF,
    smtp_host: "smtp.resend.com",
    smtp_admin_email: smtpAdmin,
    templates: Object.keys(templates).filter((k) => k.startsWith("mailer_subjects_")),
    note: "Rate limit Auth por defecto ~30 correos/h; sube en Dashboard → Auth → Rate limits si hace falta.",
  }),
);