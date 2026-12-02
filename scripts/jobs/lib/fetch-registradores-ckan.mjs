/**
 * Descarga CSV de compraventas vía API CKAN (opendata.registradores.org).
 * Fallback cuando la URL directa devuelve HTML/WAF.
 */
import { parseRegistradoresCompraventa } from "./parse-official-csv.mjs";

const PACKAGE_IDS = [
  "3d2cc420-3aa4-482e-8114-834511aae1c7",
  "es-estadistica-inmobiliaria-compraventas-residenciales",
];

async function packageShow(id) {
  const res = await fetch(
    `https://opendata.registradores.org/api/3/action/package_show?id=${encodeURIComponent(id)}`,
    {
      headers: { "User-Agent": "RadarInversion-official-sync/1.0" },
      signal: AbortSignal.timeout(60_000),
    }
  );
  if (!res.ok) return null;
  const text = await res.text();
  if (text.includes("<html")) return null;
  let json;
  try {
    json = JSON.parse(text);
  } catch {
    return null;
  }
  return json?.success ? json.result : null;
}

function pickCsvResource(pkg) {
  const resources = pkg?.resources ?? [];
  return (
    resources.find((r) => /csv/i.test(r.format ?? "") && /compraventa|vivienda|residencial/i.test(`${r.name} ${r.description}`)) ??
    resources.find((r) => /csv/i.test(r.format ?? ""))
  );
}

export async function fetchRegistradoresCompraventaCsv() {
  for (const id of PACKAGE_IDS) {
    const pkg = await packageShow(id);
    const res = pickCsvResource(pkg);
    if (!res?.url) continue;
    const dl = await fetch(res.url, {
      headers: { "User-Agent": "RadarInversion-official-sync/1.0", Accept: "text/csv,*/*" },
      redirect: "follow",
      signal: AbortSignal.timeout(120_000),
    });
    const text = await dl.text();
    if (!dl.ok || text.includes("<html") || text.length < 200) continue;
    const provinces = parseRegistradoresCompraventa(text);
    if (provinces.length > 0) return { text, provinces, resourceUrl: res.url };
  }
  return null;
}