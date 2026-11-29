// Segunda pasada: variantes de neutral fuertes residuales.
import { readFileSync, writeFileSync } from "node:fs";

const files = process.argv.slice(2);
const map = [
  ["text-neutral-950", "text-ink"],
  ["bg-neutral-950", "bg-lime"],
  ["bg-neutral-900", "bg-lime"],
  ["bg-neutral-800", "bg-lime/85"],
  ["bg-neutral-200", "bg-raised"],
  ["bg-neutral-100", "bg-raised"],
  ["border-neutral-400", "border-line"],
  ["border-neutral-300", "border-line"],
  ["border-neutral-200", "border-line"],
  ["text-neutral-900", "text-ink"],
  ["text-neutral-800", "text-ink"],
  ["text-neutral-700", "text-ink-muted"],
  ["hover:border-neutral-950", "hover:border-lime/60"],
  ["hover:bg-neutral-900", "hover:brightness-105"],
  ["hover:bg-neutral-800", "hover:brightness-105"],
  ["ring-neutral-900/10", "ring-lime/20"],
];
for (const f of files) {
  let c = readFileSync(f, "utf8");
  for (const [a, b] of map) c = c.split(a).join(b);
  writeFileSync(f, c);
  console.log("ok", f);
}
