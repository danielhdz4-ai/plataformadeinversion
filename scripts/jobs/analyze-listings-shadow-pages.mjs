/**
 * Recorre el catálogo en páginas (ENGINE_SHADOW_PAGES × ENGINE_SHADOW_LIMIT).
 *   ENGINE_V2=1 node scripts/ops/run-with-supabase-service-role.mjs node scripts/jobs/analyze-listings-shadow-pages.mjs
 */
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = join(dirname(fileURLToPath(import.meta.url)), "../..");
const pages = Number(process.env.ENGINE_SHADOW_PAGES ?? "8");
const limit = Number(process.env.ENGINE_SHADOW_LIMIT ?? "500");
const runner = join(root, "scripts/jobs/analyze-listings-shadow.mjs");
const invoke = join(root, "scripts/ops/run-with-supabase-service-role.mjs");

let total = 0;
for (let page = 0; page < pages; page++) {
  const offset = page * limit;
  const env = { ...process.env, ENGINE_V2: "1", ENGINE_SHADOW_LIMIT: String(limit), ENGINE_SHADOW_OFFSET: String(offset) };
  const child = spawnSync(process.execPath, [invoke, "node", runner], {
    cwd: root,
    env,
    encoding: "utf8",
    stdio: ["inherit", "pipe", "inherit"],
    maxBuffer: 64 * 1024 * 1024,
  });
  const line = (child.stdout ?? "").trim().split("\n").pop() ?? "";
  console.log(`page ${page + 1}/${pages} offset ${offset}: ${line}`);
  const m = line.match(/(\d+)\s*\/\s*(\d+)/);
  if (m) total += Number(m[1]);
  if (child.status !== 0) process.exit(child.status ?? 1);
  if (m && Number(m[2]) < limit) break;
}
console.log("total upserted (approx):", total);