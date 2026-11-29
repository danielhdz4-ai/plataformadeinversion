import { readFileSync } from "node:fs";
const t = readFileSync(".env.local", "utf8");
for (const l of t.split(/\r?\n/)) {
  const m = /^([A-Z0-9_]+)=(.*)$/.exec(l.trim());
  if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
}
const { createClient } = await import("@supabase/supabase-js");
const { searchAltamira, ALTAMIRA_PROVINCE, mapAltamiraFicha } = await import("../scrapers/lib/altamira-api.mjs");
const s = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);

const { data: rows } = await s
  .from("listings")
  .select("id, source_external_id")
  .eq("source_portal", "altamira");
const byRef = new Map((rows ?? []).map((r) => [r.source_external_id, r.id]));
console.log("altamira en BD:", byRef.size);

let fixed = 0;
for (const [city, provinceId] of Object.entries(ALTAMIRA_PROVINCE)) {
  for (let pagina = 1; pagina <= 12; pagina++) {
    let res;
    try {
      res = await searchAltamira({ idProvincia: provinceId, pagina, limite: 12 });
    } catch {
      break;
    }
    if (!res.fichas.length) break;
    for (const f of res.fichas) {
      const id = byRef.get(String(f.referencia ?? ""));
      if (!id) continue;
      const mapped = mapAltamiraFicha(f);
      if (!mapped) continue;
      const { error } = await s
        .from("listings")
        .update({ source_url: mapped.sourceUrl, thumbnail_url: mapped.thumbnail ?? null })
        .eq("id", id);
      if (!error) fixed++;
    }
    if (pagina * 12 >= res.total) break;
  }
  if (fixed >= byRef.size) break;
}
console.log("urls reparadas:", fixed);
