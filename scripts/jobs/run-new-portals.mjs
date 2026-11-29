import { readFileSync } from "node:fs";
const t = readFileSync(".env.local", "utf8");
for (const l of t.split(/\r?\n/)) {
  const m = /^([A-Z0-9_]+)=(.*)$/.exec(l.trim());
  if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
}
process.env.SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
process.env.DRY_RUN = process.argv.includes("--dry") ? "1" : "";

const jobs = (process.argv[2] ?? "altamira").split(",");
const max = Number(process.argv[3] ?? 40);

if (jobs.includes("altamira")) {
  const { runAltamiraSale } = await import("../scrapers/lib/run-altamira-scrape.mjs");
  for (const city of ["madrid", "barcelona", "valencia"]) {
    process.env.MAX_LISTINGS = String(max);
    const r = await runAltamiraSale({ citySlug: city, maxPages: Math.ceil(max / 12) });
    console.log("altamira", city, JSON.stringify(r));
  }
}
if (jobs.includes("servihabitat")) {
  const { runServihabitatSale } = await import("../scrapers/lib/run-servihabitat-scrape.mjs");
  for (const city of ["madrid", "barcelona", "valencia"]) {
    process.env.MAX_LISTINGS = String(max);
    const r = await runServihabitatSale({ citySlug: city, maxSections: 10 });
    console.log("servihabitat", city, JSON.stringify(r));
  }
}
