/** Mide el Scan de zonas principales tras el precálculo (debe leer map_zone_cache). */
import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { PRIMARY_ZONES } from "./precompute-map-zones.mjs";

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), "../..");
for (const f of [".env.local", "apps/web/.env.local"]) {
  try {
    for (const line of readFileSync(join(repoRoot, f), "utf8").split(/\r?\n/)) {
      const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
      if (m && !process.env[m[1]]) process.env[m[1]] = m[2].trim().replace(/^["']|["']$/g, "");
    }
  } catch {}
}
const BASE = "https://radarinversion.com";
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const svc = process.env.SUPABASE_SERVICE_ROLE_KEY;
const admin = createClient(url, svc, { auth: { persistSession: false } });
const email = `map-fast-${Date.now()}@radarinversion.com`;
const password = `Fast!${Date.now().toString(36)}9Aa`;
const { data: created } = await admin.auth.admin.createUser({ email, password, email_confirm: true });
const anon = createClient(url, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY, { auth: { persistSession: false } });
const { data: si } = await anon.auth.signInWithPassword({ email, password });
const ref = new URL(url).hostname.split(".")[0];
const cookie = `sb-${ref}-auth-token=base64-${Buffer.from(JSON.stringify(si.session), "utf8").toString("base64url")}`;
const rows = [];
for (const [city, b] of Object.entries(PRIMARY_ZONES)) {
  const qs = new URLSearchParams({ minLng: String(b.minLng), minLat: String(b.minLat), maxLng: String(b.maxLng), maxLat: String(b.maxLat), zoom: "11" });
  const t0 = Date.now();
  const r = await fetch(`${BASE}/api/map/listings?${qs}`, { headers: { cookie } });
  const j = await r.json().catch(() => ({}));
  rows.push({ city, status: r.status, ms: Date.now() - t0, features: j.features?.length ?? 0 });
}
console.table(rows);
await admin.auth.admin.deleteUser(created.user.id).catch(() => {});
