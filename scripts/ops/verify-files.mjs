import { statSync } from "node:fs";

const files = [
  "apps/web/app/app/immersive.css",
  "apps/web/app/app/globals-app.css",
  "apps/web/package.json",
  "packages/roi-engine/package.json",
];
for (const f of files) {
  try {
    console.log(f, statSync(f).size, "bytes");
  } catch {
    console.log(f, "NO EXISTE");
  }
}
