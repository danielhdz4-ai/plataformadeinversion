/**
 * Portales bancarios/servicers — venta residencial España.
 * Hipoges, Solvia, Altamira (API JSON), Servihabitat (HTML + schema.org).
 *
 * Env:
 *   MAX_LISTINGS=500                    (por portal)
 *   PORTALS=hipoges,solvia,altamira,servihabitat
 *   ALTAMIRA_PROVINCES=madrid,barcelona,valencia
 *   SERVIHABITAT_CITIES=madrid,barcelona,valencia
 */
import { runHipogesSale } from "../scrapers/lib/run-hipoges-scrape.mjs";
import { runSolviaSale } from "../scrapers/lib/run-solvia-scrape.mjs";
import { runAltamiraSale } from "../scrapers/lib/run-altamira-scrape.mjs";
import { runServihabitatSale } from "../scrapers/lib/run-servihabitat-scrape.mjs";
import { ALTAMIRA_PROVINCE } from "../scrapers/lib/altamira-api.mjs";

process.env.MAX_LISTINGS = process.env.MAX_LISTINGS ?? "1500";
const portals = (process.env.PORTALS ?? "hipoges,solvia,altamira,servihabitat").split(",").map((s) => s.trim());
const results = {};

if (portals.includes("hipoges")) {
  try {
    results.hipoges = await runHipogesSale();
  } catch (e) {
    results.hipoges = { ok: false, error: e instanceof Error ? e.message : String(e) };
  }
}
if (portals.includes("solvia")) {
  try {
    results.solvia = await runSolviaSale();
  } catch (e) {
    results.solvia = { ok: false, error: e instanceof Error ? e.message : String(e) };
  }
}
if (portals.includes("altamira")) {
  const cities = (process.env.ALTAMIRA_PROVINCES ?? "madrid,barcelona,valencia,sevilla,malaga")
    .split(",")
    .map((s) => s.trim())
    .filter((c) => ALTAMIRA_PROVINCE[c]);
  results.altamira = [];
  for (const city of cities) {
    try {
      const r = await runAltamiraSale({
        citySlug: city,
        maxPages: Number(process.env.ALTAMIRA_MAX_PAGES ?? "12"),
      });
      results.altamira.push({ city, inserted: r.inserted, seen: r.seen });
    } catch (e) {
      results.altamira.push({ city, ok: false, error: e instanceof Error ? e.message : String(e) });
    }
  }
}
if (portals.includes("servihabitat")) {
  const cities = (process.env.SERVIHABITAT_CITIES ?? "madrid,barcelona,valencia,sevilla,malaga")
    .split(",")
    .map((s) => s.trim());
  results.servihabitat = [];
  for (const city of cities) {
    try {
      const r = await runServihabitatSale({
        citySlug: city,
        maxSections: Number(process.env.SERVIHABITAT_MAX_SECTIONS ?? "10"),
      });
      results.servihabitat.push({ city, inserted: r.inserted, seen: r.seen });
    } catch (e) {
      results.servihabitat.push({ city, ok: false, error: e instanceof Error ? e.message : String(e) });
    }
  }
}

console.log(JSON.stringify({ ok: true, results }));
