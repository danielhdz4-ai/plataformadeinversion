import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "../..");
const env = {};
for (const f of [".env.local", "apps/web/.env.local"]) {
  try {
    for (const line of readFileSync(join(root, f), "utf8").split(/\r?\n/)) {
      const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
      if (m) env[m[1]] = m[2].trim().replace(/^["']|["']$/g, "");
    }
  } catch {}
}
const ref = env.SUPABASE_PROJECT_REF ?? "bwxyskymbgyaidhubhnt";
const token = env.SUPABASE_ACCESS_TOKEN;
const sql = readFileSync(join(root, "supabase/migrations/20251217190000_feed_showcase_v12_ranking_tiebreak.sql"), "utf8");

export async function runSql(query) {
  const res = await fetch(`https://api.supabase.com/v1/projects/${ref}/database/query`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ query }),
  });
  return { status: res.status, text: await res.text() };
}

if (process.argv[1]?.endsWith("apply-feed-showcase-v12.mjs")) {
  const r = await runSql(sql);
  console.log("apply", r.status, r.text.slice(0, 300));
  if (r.status >= 300) process.exit(1);
  const ex = await runSql("select public.refresh_feed_showcase() as n");
  console.log("refresh", ex.status, ex.text.slice(0, 200));
  const t = await runSql(`
    select count(*) filter (where rank <= 100) as top_rows,
           count(*) filter (where rank between 1 and 100 and rank <> row_number() over (order by rank)) as dummy
    from public.feed_showcase`);
  const q = (s) => runSql(s).then((x) => console.log(x.text.slice(0, 500)));
  await q("select count(*) n, max(rank) max_rank from public.feed_showcase");
  await q("select lower(coalesce(city,'(sin)')) c, count(*) n from public.feed_showcase where rank <= 100 group by 1 order by 2 desc limit 8");
  await q("select source_portal, count(*) n from public.feed_showcase where rank <= 100 group by 1 order by 2 desc");
  await q("select showcase_count, listable_count, verified_count from public.feed_showcase_meta where id=1");
}


