/**
 * Importa geometría censal INE para provincias Tier 1 (una cola, sin agente).
 * Uso: node scripts/jobs/sync-ine-census-tier1.mjs
 */
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";

const root = join(dirname(fileURLToPath(import.meta.url)), "../..");
const list = JSON.parse(
  readFileSync(join(root, "scripts/jobs/data/ine-tier1-provinces.json"), "utf8")
);
const codes = list.province_codes ?? [];

for (const cpro of codes) {
  console.log(`\n=== provincia ${cpro} ===`);
  const r = spawnSync(
    "node",
    [join(root, "scripts/jobs/sync-ine-census-province.mjs"), cpro],
    { stdio: "inherit", cwd: root, env: process.env }
  );
  if (r.status !== 0) {
    console.error(`provincia ${cpro} falló`);
    process.exit(r.status ?? 1);
  }
}

console.log(JSON.stringify({ ok: true, provinces: codes.length }));