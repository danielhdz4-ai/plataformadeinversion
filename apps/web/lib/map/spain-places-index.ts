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

function pushIndex(name: string, ccaa: string, lng: number, lat: number, bbox: [number, number, number, number] | null, slug: string) {
  const row: IndexedRow = {
    keys: new Set(),
    hit: entryToHit(name, ccaa, lng, lat, bbox),
  };
  addKeys(row, name, slug, ccaa);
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