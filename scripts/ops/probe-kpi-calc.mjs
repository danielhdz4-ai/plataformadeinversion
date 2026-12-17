import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), "../..");
for (const f of [".env.local", "apps/web/.env.local"]) {
  try {
    for (const line of readFileSync(join(repoRoot, f), "utf8").split(/\r?\n/)) {
      const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
      if (m && !process.env[m[1]]) process.env[m[1]] = m[2].trim().replace(/^["']|["']$/g, "");
    }
  } catch {}
}
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const admin = createClient(url, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
const email = `kpi-${Date.now()}@radarinversion.com`;
const password = `Kpi!${Date.now().toString(36)}9Aa`;
const c = await admin.auth.admin.createUser({ email, password, email_confirm: true });
const anon = createClient(url, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY, { auth: { persistSession: false } });
const { data: si } = await anon.auth.signInWithPassword({ email, password });
const ref = new URL(url).hostname.split(".")[0];
const cookie = `sb-${ref}-auth-token=base64-${Buffer.from(JSON.stringify(si.session), "utf8").toString("base64url")}`;
for (const q of ["limit=100&showcase=1", "limit=100&pins=0", "limit=100"]) {
  const r = await fetch(`https://radarinversion.com/api/opportunities?${q}`, { headers: { cookie } });
  const j = await r.json();
  console.log(q, "items", j.items?.length, "totalQualified", j.totalQualified, "scanned", j.scanned, "hidden", j.hiddenByPlan, "source", j.source);
}
const html = await fetch("https://radarinversion.com/app/calculator?ccaa=cataluna", { headers: { cookie } });
const t = await html.text();
console.log("calc cataluna status", html.status, "has Catalu?", /Catalu/.test(t), "selected Madrid?", /selected[^>]*>[^<]*Madrid/.test(t), "selected Catalu?", /selected[^>]*>[^<]*Catalu/.test(t));
const html2 = await fetch("https://radarinversion.com/app/calculator", { headers: { cookie } });
const t2 = await html2.text();
console.log("calc default status", html2.status, "selected Madrid?", /selected[^>]*>[^<]*Madrid/.test(t2));
await admin.auth.admin.deleteUser(c.data.user.id).catch(() => {});
