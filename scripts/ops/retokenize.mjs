// Reemplazo masivo de colores heredados por tokens Brasa.
import { readFileSync, writeFileSync } from "node:fs";

const files = process.argv.slice(2);
const map = {
  "border-neutral-200/90": "border-line",
  "bg-white/95": "bg-surface/95",
  "bg-white/90": "bg-surface/90",
  "bg-white": "bg-surface",
  "text-neutral-900": "text-ink",
  "text-neutral-800": "text-ink",
  "text-neutral-700": "text-ink-muted",
  "text-neutral-600": "text-ink-muted",
  "text-neutral-500": "text-ink-muted",
  "text-neutral-400": "text-ink-muted",
  "border-neutral-200": "border-line",
  "border-neutral-300": "border-line",
  "border-neutral-100": "border-line",
  "bg-neutral-50": "bg-raised",
  "bg-neutral-100": "bg-raised",
  "bg-neutral-900": "bg-lime",
  "hover:bg-neutral-800": "hover:brightness-105",
  "text-white": "text-lime-ink",
  "bg-amber-100": "bg-amber/15",
  "bg-amber-50": "bg-amber/10",
  "text-amber-950": "text-amber",
  "text-amber-900": "text-amber",
  "text-amber-800": "text-amber",
  "border-amber-200": "border-amber/30",
  "border-violet-300": "border-lime/50",
  "border-violet-200": "border-line",
  "bg-violet-50": "bg-raised",
  "text-violet-950": "text-ink",
  "text-violet-900": "text-ink",
  "text-violet-800": "text-lime",
  "border-orange-200": "border-lime/40",
  "bg-orange-50": "bg-lime/10",
  "hover:bg-orange-100": "hover:bg-lime/20",
  "text-orange-950": "text-ink",
  "text-orange-900": "text-ink",
  "text-orange-700": "text-lime",
  "bg-orange-600": "bg-lime",
  "accent-violet-700": "accent-lime",
  "accent-neutral-950": "accent-lime",
  "bg-emerald-600": "bg-lime",
  "bg-emerald-100": "bg-lime/15",
  "text-emerald-950": "text-lime",
  "text-emerald-900": "text-lime",
  "text-emerald-800": "text-mint",
  "text-emerald-700": "text-mint",
  "border-red-200": "border-clay/40",
  "bg-red-50": "bg-clay/10",
  "text-red-900": "text-clay",
  "text-red-800": "text-clay",
  "hover:bg-white": "hover:bg-surface",
  "hover:text-neutral-900": "hover:text-ink",
  "hover:text-neutral-800": "hover:text-ink",
  "focus:border-neutral-400": "focus:border-lime",
  "focus:ring-neutral-900/5": "focus:ring-lime/10",
};
const keys = Object.keys(map).sort((a, b) => b.length - a.length);
for (const f of files) {
  let c = readFileSync(f, "utf8");
  for (const k of keys) c = c.split(k).join(map[k]);
  writeFileSync(f, c);
  console.log("ok", f);
}
