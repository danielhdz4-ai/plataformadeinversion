// Diagnóstico: ¿qué filtro del cliente vacía el feed de Oportunidades?
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const HERE = dirname(fileURLToPath(import.meta.url));
const data = JSON.parse(readFileSync(join(HERE, "__probe-feed.json"), "utf8"));

const {
  listingMatchesBedroomFilter,
  listingMatchesBathroomFilter,
  listingMatchesSqmFilter,
  listingMatchesPriceFilter,
  listingMatchesPortalFilter,
} = await import("../../apps/web/lib/scan/apply-scan-filters.ts");

const filters = {
  priceMin: 0,
  priceMax: 2_000_000,
  sqmMin: 0,
  sqmMax: 500,
  allowedBedrooms: [],
  bedroomsMinPlus: 4,
  allowedBathrooms: [],
  bathroomsMinPlus: 4,
  sourcePortals: ["kelify", "idealista", "pisos_com", "hipoges", "solvia", "fotocasa", "habitaclia"],
  minRoiGross: 0,
  onlyWithRoi: false,
};

const checks = [
  ["precio", (r) => listingMatchesPriceFilter(Number(r.price), filters)],
  ["habitaciones", (r) => listingMatchesBedroomFilter(r.bedrooms, filters)],
  ["baños", (r) => listingMatchesBathroomFilter(r.bathrooms, filters)],
  ["m²", (r) => listingMatchesSqmFilter(r.sqm, filters)],
  ["portal", (r) => listingMatchesPortalFilter(r.source_portal, filters)],
];

let rows = data.items;
console.log(`entrada: ${rows.length}`);
for (const [name, pred] of checks) {
  const before = rows.length;
  const fails = rows.filter((r) => !pred(r));
  rows = rows.filter(pred);
  console.log(
    `${name.padEnd(13)} ${before} → ${rows.length}  (${fails.length} fuera)  ej: ${fails
      .slice(0, 2)
      .map((r) => `beds=${r.bedrooms},baths=${r.bathrooms},sqm=${r.sqm},portal=${r.source_portal}`)
      .join(" | ")}`
  );
}
