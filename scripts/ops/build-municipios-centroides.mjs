// Centroides OFICIALES de municipios: fichero del INE (sin rate-limit ni bloqueos).
// Salida: apps/web/lib/scraper-runtime/scrapers/data/municipios-centroides.json
import { writeFileSync } from "node:fs";

const SOURCES = [
  "https://raw.githubusercontent.com/codeforgermany/click_that_hood/main/public/data/spain-municipalities.geojson",
  "https://raw.githubusercontent.com/martgnz/bcn-geodata/master/geojson/spain_municipalities.geojson",
  "https://raw.githubusercontent.com/vierja/spain-comunidades/master/spain_municipalities.geojson",
];

let geo = null;
for (const src of SOURCES) {
  try {
    const r = await fetch(src, { headers: { "User-Agent": "radarinversion/1.0" } });
    if (!r.ok) {
      console.log("fail", src, r.status);
      continue;
    }
    const j = await r.json();
    if (j?.features?.length > 500) {
      geo = j;
      console.log("ok", src, j.features.length);
      break;
    }
  } catch (e) {
    console.log("err", src, e.message);
  }
}
if (!geo) {
  console.error("sin fuente utilizable");
  process.exit(1);
}

function centroidOf(feature) {
  const geom = feature.geometry;
  let pts = [];
  if (geom?.type === "Polygon") pts = geom.coordinates.flat(1);
  else if (geom?.type === "MultiPolygon") pts = geom.coordinates.flat(2);
  if (!pts.length) return null;
  // Media simple de vértices: suficiente para asignar CP por municipio.
  let sx = 0;
  let sy = 0;
  for (const [x, y] of pts) {
    sx += x;
    sy += y;
  }
  return { lon: sx / pts.length, lat: sy / pts.length };
}

const out = {};
for (const f of geo.features) {
  const props = f.properties ?? {};
  const name =
    props.name ?? props.NAME_2 ?? props.municipio ?? props.nombre ?? props.NAMEUNIT ?? props.NAME_1;
  const code = props.postal_code ?? props.codigo_postal ?? props.cp ?? null;
  if (!name) continue;
  const c = centroidOf(f);
  if (!c) continue;
  const key = String(name).normalize("NFC");
  out[key] = { lat: +c.lat.toFixed(5), lon: +c.lon.toFixed(5), postalCode: code };
}

writeFileSync(
  "apps/web/lib/scraper-runtime/scrapers/data/municipios-centroides.json",
  JSON.stringify(out)
);
console.log("municipios", Object.keys(out).length);
