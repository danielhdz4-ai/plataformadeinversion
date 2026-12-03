import type { GeocodeHit } from "@/lib/map/geocode-spain";
import { normalizePlaceQuery } from "@/lib/map/normalize-place-query";
import spainLocations from "../../../../scripts/scrape/spain-locations.json";

type Tier1 = {
  slug: string;
  name: string;
  ccaa: string;
  bbox?: [number, number, number, number];
  center?: never;
};

type Tier2 = {
  slug: string;
  name: string;
  ccaa: string;
  center?: [number, number];
  bbox?: [number, number, number, number];
  bboxDelta?: number;
};

function bboxFromCenter(lng: number, lat: number, delta: number): [number, number, number, number] {
  return [lng - delta, lat - delta, lng + delta, lat + delta];
}

function entryToHit(
  name: string,
  ccaa: string,
  lng: number,
  lat: number,
  bbox: [number, number, number, number] | null
): GeocodeHit {
  return {
    label: [name, ccaa, "España"].join(", "),
    lat,
    lng,
    bbox,
  };
}

type IndexedRow = {
  keys: Set<string>;
  hit: GeocodeHit;
};

const INDEX: IndexedRow[] = [];

function addKeys(row: IndexedRow, ...parts: string[]) {
  for (const p of parts) {
    const k = normalizePlaceQuery(p);
    if (k.length >= 2) row.keys.add(k);
  }
}

function pushIndex(
  name: string,
  ccaa: string,
  lng: number,
  lat: number,
  bbox: [number, number, number, number] | null,
  slug: string,
  aliases: string[] = []
) {
  const row: IndexedRow = {
    keys: new Set(),
    hit: entryToHit(name, ccaa, lng, lat, bbox),
  };
  addKeys(row, name, slug, ccaa, ...aliases);
  for (const w of normalizePlaceQuery(name).split(" ")) {
    if (w.length >= 3) row.keys.add(w);
  }
  INDEX.push(row);
}

for (const t of spainLocations.tier1 as unknown as Tier1[]) {
  let lng: number;
  let lat: number;
  let bbox: [number, number, number, number] | null = null;
  if (t.bbox) {
    const [minLng, minLat, maxLng, maxLat] = t.bbox;
    lng = (minLng + maxLng) / 2;
    lat = (minLat + maxLat) / 2;
    bbox = t.bbox;
  } else continue;
  pushIndex(t.name, t.ccaa, lng, lat, bbox, t.slug);
}

for (const t of spainLocations.tier2 as unknown as Tier2[]) {
  let lng: number;
  let lat: number;
  let bbox: [number, number, number, number] | null = null;
  if (t.bbox) {
    const [minLng, minLat, maxLng, maxLat] = t.bbox;
    lng = (minLng + maxLng) / 2;
    lat = (minLat + maxLat) / 2;
    bbox = t.bbox;
  } else if (t.center) {
    [lng, lat] = t.center;
    const d = t.bboxDelta ?? 0.08;
    bbox = bboxFromCenter(lng, lat, d);
  } else continue;
  pushIndex(t.name, t.ccaa, lng, lat, bbox, t.slug);
}

/** CCAA / provincias por nombre (centro aproximado de la comunidad). */
const ADMIN_PLACES: { name: string; ccaa: string; lng: number; lat: number; delta: number }[] = [
  { name: "Asturias", ccaa: "Asturias", lng: -5.84, lat: 43.36, delta: 0.35 },
  { name: "Andalucía", ccaa: "Andalucía", lng: -4.5, lat: 37.5, delta: 1.2 },
  { name: "Comunidad Valenciana", ccaa: "Comunidad Valenciana", lng: -0.5, lat: 39.4, delta: 0.9 },
  { name: "Cataluña", ccaa: "Cataluña", lng: 2.1, lat: 41.5, delta: 1.0 },
  { name: "Galicia", ccaa: "Galicia", lng: -7.8, lat: 42.8, delta: 1.0 },
  { name: "Castilla y León", ccaa: "Castilla y León", lng: -4.5, lat: 41.7, delta: 1.2 },
  { name: "Castilla-La Mancha", ccaa: "Castilla-La Mancha", lng: -3.0, lat: 39.5, delta: 1.0 },
  { name: "País Vasco", ccaa: "País Vasco", lng: -2.5, lat: 43.0, delta: 0.45 },
  { name: "Aragón", ccaa: "Aragón", lng: -1.0, lat: 41.5, delta: 0.8 },
  { name: "Extremadura", ccaa: "Extremadura", lng: -6.0, lat: 39.2, delta: 0.9 },
  { name: "Cantabria", ccaa: "Cantabria", lng: -3.8, lat: 43.4, delta: 0.35 },
  { name: "La Rioja", ccaa: "La Rioja", lng: -2.45, lat: 42.47, delta: 0.25 },
  { name: "Navarra", ccaa: "Navarra", lng: -1.64, lat: 42.82, delta: 0.4 },
  { name: "Baleares", ccaa: "Baleares", lng: 2.9, lat: 39.6, delta: 0.5 },
  { name: "Canarias", ccaa: "Canarias", lng: -15.5, lat: 28.3, delta: 1.0 },
  { name: "Región de Murcia", ccaa: "Región de Murcia", lng: -1.13, lat: 37.99, delta: 0.35 },
];

for (const a of ADMIN_PLACES) {
  pushIndex(
    a.name,
    a.ccaa,
    a.lng,
    a.lat,
    bboxFromCenter(a.lng, a.lat, a.delta),
    normalizePlaceQuery(a.name)
  );
}

/** Área metropolitana y barrios frecuentes (respuesta instantánea, sin Nominatim). */
const EXTRA_PLACES: {
  name: string;
  ccaa: string;
  lng: number;
  lat: number;
  bbox: [number, number, number, number];
  slug: string;
  aliases?: string[];
}[] = [
  {
    name: "l'Hospitalet de Llobregat",
    ccaa: "Cataluña",
    lng: 2.0996318,
    lat: 41.3595118,
    bbox: [2.0864298, 41.3351454, 2.1389866, 41.3802909],
    slug: "hospitalet",
    aliases: ["hospitalet de llobregat", "l hospitalet de llobregat", "lhospitalet"],
  },
  {
    name: "Badalona",
    ccaa: "Cataluña",
    lng: 2.248254,
    lat: 41.4493539,
    bbox: [2.2110511, 41.4261624, 2.2699776, 41.4929167],
    slug: "badalona",
  },
  {
    name: "Cornellà de Llobregat",
    ccaa: "Cataluña",
    lng: 2.070149,
    lat: 41.357894,
    bbox: [2.045, 41.335, 2.095, 41.38],
    slug: "cornella",
    aliases: ["cornella de llobregat", "cornellà"],
  },
  {
    name: "Sant Adrià de Besòs",
    ccaa: "Cataluña",
    lng: 2.2185,
    lat: 41.4264,
    bbox: [2.19, 41.41, 2.25, 41.44],
    slug: "sant-adria",
    aliases: ["sant adria", "sant adria de besos"],
  },
  {
    name: "Gràcia",
    ccaa: "Cataluña",
    lng: 2.1582812,
    lat: 41.4065767,
    bbox: [2.1297176, 41.395562, 2.1720527, 41.4248921],
    slug: "gracia-barcelona",
    aliases: ["gracia", "gracia barcelona", "barrio gracia"],
  },
  {
    name: "Sants-Montjuïc",
    ccaa: "Cataluña",
    lng: 2.1349117,
    lat: 41.3753288,
    bbox: [2.1029193, 41.3170354, 2.1834675, 41.3854948],
    slug: "sants",
    aliases: ["sants", "sants montjuic", "sants barcelona", "barrio sants"],
  },
  {
    name: "Eixample",
    ccaa: "Cataluña",
    lng: 2.165,
    lat: 41.392,
    bbox: [2.13, 41.37, 2.19, 41.41],
    slug: "eixample",
    aliases: ["eixample barcelona", "l eixample", "leixample"],
  },
  {
    name: "Chamberí",
    ccaa: "Comunidad de Madrid",
    lng: -3.705302,
    lat: 40.4389621,
    bbox: [-3.7198555, 40.4248919, -3.6884365, 40.4471188],
    slug: "chamberi",
    aliases: ["chamberi madrid", "barrio chamberi"],
  },
  {
    name: "Salamanca",
    ccaa: "Comunidad de Madrid",
    lng: -3.675,
    lat: 40.43,
    bbox: [-3.69, 40.415, -3.66, 40.445],
    slug: "salamanca-madrid",
    aliases: ["salamanca madrid", "barrio salamanca"],
  },
  {
    name: "Getafe",
    ccaa: "Comunidad de Madrid",
    lng: -3.732,
    lat: 40.305,
    bbox: [-3.78, 40.28, -3.68, 40.33],
    slug: "getafe",
  },
  {
    name: "Móstoles",
    ccaa: "Comunidad de Madrid",
    lng: -3.864,
    lat: 40.322,
    bbox: [-3.92, 40.29, -3.81, 40.35],
    slug: "mostoles",
    aliases: ["mostoles"],
  },
];

for (const p of EXTRA_PLACES) {
  pushIndex(p.name, p.ccaa, p.lng, p.lat, p.bbox, p.slug, p.aliases ?? []);
}

function scoreRow(row: IndexedRow, qNorm: string, tokens: string[]): number {
  let best = 0;
  for (const k of row.keys) {
    if (k === qNorm) best = Math.max(best, 100);
    else if (k.startsWith(qNorm) || qNorm.startsWith(k)) best = Math.max(best, 85);
    else if (k.includes(qNorm) || qNorm.includes(k)) best = Math.max(best, 60);
  }
  const labelNorm = normalizePlaceQuery(row.hit.label);
  const tokenHits = tokens.filter((t) => labelNorm.includes(t)).length;
  best = Math.max(best, tokenHits * 25);
  if (labelNorm.startsWith(tokens[0] ?? "")) best += 15;
  return best;
}

/**
 * Resolución instantánea de municipios / provincias conocidos (sin Nominatim).
 * Cubre variantes sin tilde: gijon → Gijón.
 */
export function searchSpainPlacesIndex(q: string): GeocodeHit[] {
  const qNorm = normalizePlaceQuery(q);
  if (qNorm.length < 2) return [];
  const tokens = qNorm.split(/\s+/).filter(Boolean);

  const scored = INDEX.map((row) => ({ row, score: scoreRow(row, qNorm, tokens) }))
    .filter((s) => s.score >= 55)
    .sort((a, b) => b.score - a.score);

  const seen = new Set<string>();
  const out: GeocodeHit[] = [];
  for (const { row } of scored) {
    if (seen.has(row.hit.label)) continue;
    seen.add(row.hit.label);
    out.push(row.hit);
    if (out.length >= 8) break;
  }
  return out;
}