/**
 * Variables para reducir egress/logs Supabase Free en Vercel (proyecto web).
 * node --env-file=.env.local scripts/ops/vercel-env-supabase-quota.mjs
 */
import { spawnSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "../..");
const web = join(root, "apps/web");
const scope = "danielhdz4-ais-projects";

const pairs = [
  ["ZONE_FEED_LITE", "1"],
  ["MAP_LISTINGS_SINGLE_RPC", "1"],
  ["MAP_CP_SINGLE_RPC", "1"],
  ["ZONE_LIVE_INGEST", "smart"],
  ["HEALTH_LITE", "1"],
  ["LOG_CP_COLD_ZONE", "0"],
];

function addEnv(key, value, target) {
  const cmd = `npx --yes vercel env add ${key} ${target} --scope ${scope} --yes --force --type config --value ${JSON.stringify(value)}`;
  const r = spawnSync(cmd, { cwd: web, encoding: "utf8", shell: true });
  const out = `${r.stdout ?? ""}${r.stderr ?? ""}`;
  if (r.status !== 0 && !/already exists/i.test(out)) {
    console.error(key, target, out);
    return false;
  }
  return true;
}

let ok = true;
for (const target of ["production", "preview"]) {
  for (const [key, value] of pairs) {
    if (!addEnv(key, value, target)) ok = false;
  }
}
console.log(JSON.stringify({ ok, keys: pairs.map(([k]) => k) }));
process.exit(ok ? 0 : 1);