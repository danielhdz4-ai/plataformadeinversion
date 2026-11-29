import { geocodeSpain } from "./geocode-es.mjs";

const BASE = "https://www.servihabitat.com";
const HEADERS = {
  accept: "text/html,application/xhtml+xml",
  "accept-language": "es-ES,es;q=0.9",
  "user-agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36",
};

const PROVINCIA_SLUG = {
  madrid: "madrid",
  barcelona: "barcelona",
  valencia: "valencia",
  sevilla: "sevilla",
  malaga: "malaga",
  bilbao: "bizkaia",
  zaragoza: "zaragoza",
  alicante: "alicante",
  murcia: "murcia",
  mallorca: "illesbalears",
  tenerife: "santacruzdetenerife",
  las_palmas: "laspalmas",
  granada: "granada",
  cordoba: "cordoba",
  toledo: "toledo",
  guadalajara: "guadalajara",
  cadiz: "cadiz",
  castellon: "castellon",
  pontevedra: "pontevedra",
  valladolid: "valladolid",
};

async function fetchText(url) {
  const res = await fetch(url, { headers: HEADERS, redirect: "follow" });
  if (!res.ok) throw new Error(`Servihabitat HTTP ${res.status} ${url}`);
  return res.text();
}

/** URLs de sección (provincia + municipios/costas) para una provincia. */
export async function servihabitatSections(provinciaSlug) {
  const html = await fetchText(`${BASE}/es/venta/vivienda/${provinciaSlug}`);
  const links = new Set();
  for (const m of html.matchAll(/href="(\/es\/venta\/vivienda\/[a-z0-9-]+)"/g)) links.add(m[1]);
  return [...links];
}

function decodeEntities(s) {
  return String(s ?? "")
    .replace(/&amp;/g, "&")
    .replace(/&aacute;/g, "á")
    .replace(/&eacute;/g, "é")
    .replace(/&iacute;/g, "í")
    .replace(/&oacute;/g, "ó")
    .replace(/&uacute;/g, "ú")
    .replace(/&ntilde;/g, "ñ")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&middot;/g, "·")
    .replace(/&nbsp;/g, " ");
}

function titleCase(s) {
  return String(s ?? "")
    .toLowerCase()
    .replace(/(^|[\s-])([a-záéíóúñ])/g, (_, p, c) => p + c.toUpperCase());
}

/** IDs de inmuebles listados en una página de sección (con su ruta completa). */
export function extractServihabitatIds(html) {
  const map = new Map();
  for (const m of html.matchAll(/href="(\/es\/venta\/[^"#]*\/(\d{6,}))"/g)) {
    if (!map.has(m[2])) map.set(m[2], m[1]);
  }
  return [...map.entries()].map(([id, path]) => ({ id, path }));
}

export function servihabitatDetailUrl(sectionPath, id) {
  return `${BASE}${sectionPath}/${id}`;
}

function pickJsonLd(html) {
  const blocks = [...html.matchAll(/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)];
  for (const b of blocks) {
    let data;
    try {
      data = JSON.parse(b[1]);
    } catch {
      continue;
    }
    const graph = Array.isArray(data?.["@graph"]) ? data["@graph"] : Array.isArray(data) ? data : [data];
    const product = graph.find(
      (g) =>
        g &&
        (g["@type"] === "Product" ||
          g["@type"] === "Apartment" ||
          (Array.isArray(g["@type"]) && g["@type"].some((t) => t === "Product" || t === "Apartment")))
    );
    if (product) return product;
  }
  return null;
}

function pickPrice(html) {
  const inOffer = /"offers"\s*:\s*{[^}]*"price"\s*:\s*"?(\d{4,9})/i.exec(html);
  if (inOffer) return Number(inOffer[1]);
  const amount = /class="amount"[^>]*>([\s\S]{0,400}?)<\/p>/i.exec(html);
  if (amount) {
    const cleaned = decodeEntities(amount[1].replace(/<[^>]+>/g, " "));
    const n = /(\d{1,3}(?:\.\d{3})+)/.exec(cleaned);
    if (n) return Number(n[1].replace(/\./g, ""));
  }
  return null;
}

function pickPrevPrice(html) {
  const m = /precio[-\s]?anterior[\s\S]{0,300}?(\d{1,3}(?:\.\d{3})+)/i.exec(html);
  return m ? Number(m[1].replace(/\./g, "")) : null;
}

/** Convierte la ficha HTML en un registro de anuncio (o null si no es vivienda con precio). */
export async function parseServihabitatDetail(html, sourceUrl, id) {
  const ld = pickJsonLd(html) ?? {};
  const name = decodeEntities(ld.name ?? "");
  const price = pickPrice(html);
  if (!price || price < 15000) return null;

  const address = ld.address ?? {};
  const postalCode = String(address.postalCode ?? "").match(/^\d{5}$/) ? String(address.postalCode) : null;
  const locality = decodeEntities(address.addressLocality ?? "");
  const region = decodeEntities(address.addressRegion ?? "");
  const street = decodeEntities(address.streetAddress ?? "");

  let sqm = ld.floorSize?.value != null ? Number(ld.floorSize.value) : null;
  if (sqm == null) {
    const m = /([\d.,]+)\s*m(?:2|²)\s*(?:construidos|útiles)/i.exec(decodeEntities(ld.description ?? ""));
    if (m) sqm = Number(m[1].replace(/\./g, "").replace(",", "."));
  }

  const imageRaw = Array.isArray(ld.image) ? ld.image[0] : ld.image;
  const thumb = typeof imageRaw === "string" ? imageRaw : (imageRaw?.["@id"] ?? null);

  const kind = String(ld.accommodationCategory ?? "vivienda").toLowerCase();
  const city = locality && !locality.startsWith("Mad-") ? titleCase(locality) : titleCase(region);

  let lat = null;
  let lon = null;
  if (postalCode) {
    try {
      const g = await geocodeSpain(`${postalCode}, España`);
      if (g) {
        lat = g.lat ?? null;
        lon = g.lng ?? null;
      }
    } catch {
      /* geocode opcional */
    }
  }

  return {
    externalId: String(ld.sku ?? id),
    title: (name || `${kind} en ${city ?? region}`).slice(0, 200),
    price,
    sqm: sqm != null && sqm >= 15 && sqm <= 2000 ? sqm : null,
    bedrooms: ld.numberOfBedrooms != null ? Number(ld.numberOfBedrooms) : null,
    bathrooms: ld.numberOfBathroomsTotal != null ? Number(ld.numberOfBathroomsTotal) : null,
    city,
    ccaa: titleCase(region) || null,
    postalCode,
    lon,
    lat,
    thumbnail: thumb,
    sourceUrl,
    previousPrice: pickPrevPrice(html),
  };
}

export function servihabitatProvinciaSlug(citySlug) {
  return PROVINCIA_SLUG[citySlug] ?? citySlug;
}
