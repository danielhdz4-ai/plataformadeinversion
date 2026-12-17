/** Mide el Scan de zonas principales tras el precálculo (debe leer map_zone_cache). */
import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
const PRIMARY_ZONES = {
  Madrid: { minLng: -3.85, minLat: 40.3, maxLng: -3.5, maxLat: 40.52 },
  Barcelona: { minLng: 2.05, minLat: 41.3, maxLng: 2.3, maxLat: 41.5 },
  Valencia: { minLng: -0.45, minLat: 39.4, maxLng: -0.28, maxLat: 39.52 },
  Sevilla: { minLng: -6.05, minLat: 37.32, maxLng: -5.9, maxLat: 37.45 },
  Bilbao: { minLng: -3.0, minLat: 43.22, maxLng: -2.85, maxLat: 43.3 },
  Málaga: { minLng: -4.52, minLat: 36.68, maxLng: -4.36, maxLat: 36.76 },
  Zaragoza: { minLng: -1.0, minLat: 41.6, maxLng: -0.8, maxLat: 41.72 },
  Alicante: { minLng: -0.6, minLat: 38.3, maxLng: -0.42, maxLat: 38.4 },
};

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
