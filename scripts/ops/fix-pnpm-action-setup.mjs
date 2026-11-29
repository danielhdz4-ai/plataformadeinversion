import fs from "node:fs";
import { readdirSync } from "node:fs";

const OLD = "      - uses: pnpm/action-setup@v4\n        with:\n          version: 10\n";
const NEW = "      # Versión tomada de package.json#packageManager (no fijar `version`:\n      # provoca «Multiple versions of pnpm specified»).\n      - uses: pnpm/action-setup@v4\n";

let changed = 0;
for (const f of readdirSync(".github/workflows")) {
  if (!f.endsWith(".yml") && !f.endsWith(".yaml")) continue;
  const p = `.github/workflows/${f}`;
  const src = fs.readFileSync(p, "utf8");
  if (!src.includes(OLD)) continue;
  fs.writeFileSync(p, src.split(OLD).join(NEW));
  console.log("patched", p);
  changed++;
}
console.log("total", changed);
