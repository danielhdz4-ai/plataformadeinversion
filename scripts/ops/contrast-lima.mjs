// Contraste en claro: cualquier relleno lima sólido usa el lima «bright».
import { readFileSync, writeFileSync } from "node:fs";
import { execSync } from "node:child_process";

const files = execSync(
  'rg -l --pcre2 "bg-lime(?![\\\\w/-])|has-\\[:checked\\]:bg-lime" "apps/web/app" "apps/web/components" --glob "*.tsx"',
  { cwd: "D:/Proyectos/plataformadeinversion", encoding: "utf8" }
)
  .split(/\r?\n/)
  .filter(Boolean);

for (const rel of files) {
  const f = `D:/Proyectos/plataformadeinversion/${rel}`;
  let c = readFileSync(f, "utf8");
  const before = c;
  c = c.replace(/bg-lime(?![\w/-])/g, "bg-lime-bright");
  c = c.replace(/has-\[:checked\]:bg-lime(?![\w/-])/g, "has-[:checked]:bg-lime-bright");
  if (c !== before) {
    writeFileSync(f, c);
    console.log("ok", rel);
  }
}
