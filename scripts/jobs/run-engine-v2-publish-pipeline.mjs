/**
 * Sync v2 → listings + backfill is_listable con reintentos (CI / sin terminal abierto).
 * node scripts/jobs/run-engine-v2-publish-pipeline.mjs --apply
 */
import { spawnSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "../..");
const node = process.execPath;
const apply = process.argv.includes("--apply");

const syncRoundMax = Number(process.env.ENGINE_SYNC_ROUNDS ?? "400");
const syncPageSize = Number(process.env.ENGINE_SYNC_LIMIT ?? "40");
const syncMaxPages = Number(process.env.ENGINE_SYNC_MAX_PAGES ?? "25");
const syncStart = Number(process.env.ENGINE_SYNC_OFFSET ?? "0");
const backfillRounds = Number(process.env.LISTABLE_BACKFILL_ROUNDS ?? "300");
const backfillPage = Number(process.env.LISTABLE_BACKFILL_PAGE ?? "100");
const backfillMaxScan = Number(process.env.LISTABLE_BACKFILL_MAX_SCAN ?? "2500");
const skipBackfill = process.env.SKIP_LISTABLE_BACKFILL === "1";

function run(scriptRel, args = [], extraEnv = {}) {
  const r = spawnSync(node, [join(root, scriptRel), ...args], {
    cwd: root,
    env: { ...process.env, ...extraEnv },
    encoding: "utf8",
    maxBuffer: 64 * 1024 * 1024,
  });
  const out = `${r.stdout ?? ""}${r.stderr ?? ""}`;
  process.stdout.write(r.stdout ?? "");
  process.stderr.write(r.stderr ?? "");
  return { status: r.status ?? 1, out };
}

function parseCheckpoint(prefix, out) {
  const lines = out.split(/\r?\n/).filter((l) => l.startsWith(`${prefix} `));
  if (!lines.length) return null;
  try {
    return JSON.parse(lines.at(-1).slice(prefix.length + 1));
  } catch {
    return null;
  }
}

let offset = syncStart;
let syncDone = false;

for (let round = 0; round < syncRoundMax && !syncDone; round++) {
  console.log(`\n=== sync round ${round + 1} offset ${offset} ===\n`);
  const { status, out } = run("scripts/jobs/sync-engine-v2-to-listings.mjs", [], {
    ENGINE_SYNC_OFFSET: String(offset),
    ENGINE_SYNC_LIMIT: String(syncPageSize),
    ENGINE_SYNC_MAX_PAGES: String(syncMaxPages),
  });
  const cp = parseCheckpoint("SYNC_CHECKPOINT", out);
  if (cp?.status === "done") {
    syncDone = true;
    break;
  }
  if (cp?.nextOffset != null) offset = Number(cp.nextOffset);
  if (status !== 0 && cp?.status !== "partial") {
    await new Promise((r) => setTimeout(r, 15_000));
  }
}

if (!syncDone) {
  console.error(JSON.stringify({ pipeline: "engine-v2-publish", sync: "incomplete", nextOffset: offset }));
  process.exit(1);
}

if (!apply || skipBackfill) {
  console.log(
    JSON.stringify({
      pipeline: "engine-v2-publish",
      sync: "done",
      backfill: skipBackfill ? "skipped" : "audit_only_needs_apply",
    })
  );
  process.exit(0);
}

let backfillOffset = Number(process.env.LISTABLE_BACKFILL_OFFSET ?? "0");
let backfillDone = false;

for (let round = 0; round < backfillRounds && !backfillDone; round++) {
  console.log(`\n=== listable backfill round ${round + 1} from ${backfillOffset} ===\n`);
  const { status, out } = run("scripts/ops/listable-audit-backfill.mjs", ["--apply"], {
    LISTABLE_BACKFILL_OFFSET: String(backfillOffset),
    LISTABLE_BACKFILL_PAGE: String(backfillPage),
    LISTABLE_BACKFILL_MAX_SCAN: String(backfillMaxScan),
  });
  const cp = parseCheckpoint("LISTABLE_CHECKPOINT", out);
  if (cp?.status === "done") {
    backfillDone = true;
    break;
  }
  if (cp?.nextOffset != null) backfillOffset = Number(cp.nextOffset);
  if (status !== 0 && !cp) {
    await new Promise((r) => setTimeout(r, 15_000));
  }
}

console.log(
  JSON.stringify({
    pipeline: "engine-v2-publish",
    sync: "done",
    backfill: backfillDone ? "done" : "partial",
    nextBackfillOffset: backfillOffset,
  })
);
process.exit(backfillDone ? 0 : 1);