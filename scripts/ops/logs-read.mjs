import { readFileSync } from "node:fs";

const text = readFileSync(".logs.ndjson", "utf8");
const skip = /Progress: resolved|reused|downloaded, added|Scope:|Store Path|Virtual store|Lockfile|Done in|packages\//;
let n = 0;
for (const line of text.split("\n")) {
  if (!line.trim()) continue;
  let e;
  try {
    e = JSON.parse(line.slice(line.indexOf("{")));
  } catch {
    continue;
  }
  const t = (e.payload?.text ?? e.text ?? "").trim();
  if (!t || skip.test(t)) continue;
  console.log(t.slice(0, 300));
  if (++n > 70) break;
}
