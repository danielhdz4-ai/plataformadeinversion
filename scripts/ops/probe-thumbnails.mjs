// ¿Qué portales dan una URL de imagen usable? Comprueba cabeceras de 1 muestra por portal.
import { readFileSync } from "node:fs";

const env = Object.fromEntries(
  readFileSync("apps/web/.env.local", "utf8")
    .split(/\r?\n/)
    .filter((l) => l.includes("=") && !l.trim().startsWith("#"))
    .map((l) => {
      const i = l.indexOf("=");
      return [l.slice(0, i).trim(), l.slice(i + 1).trim()];
    })
);
const url = env.NEXT_PUBLIC_SUPABASE_URL;
const key = env.SUPABASE_SERVICE_ROLE_KEY;
const H = { apikey: key, Authorization: `Bearer ${key}` };

const portals = ["fotocasa", "pisos_com", "kelify", "habitaclia", "hipoges", "solvia", "idealista"];
for (const p of portals) {
  const r = await fetch(
    `${url}/rest/v1/listings?select=id,thumbnail_url,source_url&status=eq.active&operation=eq.sale&source_portal=eq.${p}&limit=3`,
    { headers: H }
  );
  const rows = await r.json();
  for (const row of rows) {
    const t = row.thumbnail_url;
    let out = "sin thumbnail";
    if (t) {
      try {
        const res = await fetch(t, {
          headers: { "User-Agent": "Mozilla/5.0", Referer: row.source_url ?? "" },
          redirect: "follow",
        });
        out = `${res.status} ${res.headers.get("content-type")} len=${res.headers.get("content-length")}`;
        await res.arrayBuffer().catch(() => {});
      } catch (e) {
        out = `ERR ${e.message}`;
      }
    }
    console.log(p.padEnd(11), String(t ?? "-").slice(0, 90), "=>", out);
    break;
  }
}
