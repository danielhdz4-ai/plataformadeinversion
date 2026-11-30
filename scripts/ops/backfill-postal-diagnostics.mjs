/**
 * Diagnóstico de CP faltante por portal y geometría.
 */
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
for (const path of ["/tmp/vercel-prod.env", "apps/web/.env.local", ".env.local"]) {
  try {
    for (const line of readFileSync(path, "utf8").split(/\r?\n/)) {
      if (!line.includes("=") || line.trim().startsWith("#")) continue;
      const i = line.indexOf("=");
      const k = line.slice(0, i).trim();
      const v = line.slice(i + 1).trim().replace(/^["']|["']$/g, "");
      if (k === "SUPABASE_SERVICE_ROLE_KEY" || !process.env[k]) process.env[k] = v;
      else if (k === "NEXT_PUBLIC_SUPABASE_URL" && !process.env.NEXT_PUBLIC_SUPABASE_URL)
        process.env[k] = v;
    }
    if (process.env.SUPABASE_SERVICE_ROLE_KEY && process.env.NEXT_PUBLIC_SUPABASE_URL) break;
  } catch {}
}
const { createClient } = require("../../apps/web/node_modules/@supabase/supabase-js");
const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);

const byPortal = new Map();
let offset = 0;
while (true) {
  const { data, error } = await db
    .from("listings")
    .select("source_portal, geom")
    .eq("status", "active")
    .or("postal_code.is.null,postal_code.eq.")
    .range(offset, offset + 999);
  if (error) throw error;
  if (!data?.length) break;
  for (const r of data) {
    const p = r.source_portal ?? "unknown";
    const e = byPortal.get(p) ?? { total: 0, withGeom: 0 };
    e.total++;
    if (r.geom) e.withGeom++;
    byPortal.set(p, e);
  }
  offset += data.length;
  if (data.length < 1000) break;
}

const sorted = [...byPortal.entries()].sort((a, b) => b[1].total - a[1].total);
console.log(
  JSON.stringify(
    {
      ok: true,
      missingCpRows: sorted.reduce((s, [, v]) => s + v.total, 0),
      byPortal: Object.fromEntries(
        sorted.map(([k, v]) => [k, { ...v, geomPct: v.total ? Math.round((v.withGeom / v.total) * 100) : 0 }])
      ),
    },
    null,
    2
  )
);