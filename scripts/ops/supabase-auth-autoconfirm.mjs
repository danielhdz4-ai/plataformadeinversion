/** Activa confirmación automática de email (acceso inmediato tras registro). */
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "../..");
const env = Object.assign(
  {},
  ...[".env.local", "apps/web/.env.local"].map((p) => {
    const out = {};
    try {
      for (const line of readFileSync(join(root, p), "utf8").split(/\n/)) {
        const m = line.match(/^SUPABASE_ACCESS_TOKEN=(.+)/);
        if (m) out.SUPABASE_ACCESS_TOKEN = m[1].trim().replace(/^["']|["']$/g, "");
      }
    } catch {
      /* */
    }
    return out;
  }),
  process.env.SUPABASE_ACCESS_TOKEN ? { SUPABASE_ACCESS_TOKEN: process.env.SUPABASE_ACCESS_TOKEN } : {},
);

const token = env.SUPABASE_ACCESS_TOKEN;
const ref = process.env.SUPABASE_PROJECT_REF ?? "bwxyskymbgyaidhubhnt";
if (!token) {
  console.error(JSON.stringify({ ok: false, error: "SUPABASE_ACCESS_TOKEN missing" }));
  process.exit(1);
}

const res = await fetch(`https://api.supabase.com/v1/projects/${ref}/config/auth`, {
  method: "PATCH",
  headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
  body: JSON.stringify({
    mailer_autoconfirm: true,
    site_url: "https://radarinversion.com",
    uri_allow_list:
      "https://radarinversion.com/auth/callback,https://www.radarinversion.com/auth/callback,http://localhost:3000/auth/callback",
  }),
});
const body = await res.text();
if (!res.ok) {
  console.error(JSON.stringify({ ok: false, status: res.status, body: body.slice(0, 300) }));
  process.exit(1);
}
console.log(JSON.stringify({ ok: true, mailer_autoconfirm: true, projectRef: ref }));