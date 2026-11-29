const BASE = "https://www.altamirainmuebles.com";
const HEADERS = {
  accept: "application/json",
  "content-type": "application/json",
  origin: BASE,
  referer: `${BASE}/`,
  "user-agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36",
};

/** Provincias con id de Altamira (idProvincia). */
export const ALTAMIRA_PROVINCE = {
  almeria: 4,
  cadiz: 11,
  cordoba: 14,
  granada: 18,
  huelva: 21,
  jaen: 23,
  malaga: 29,
  sevilla: 41,
  huesca: 22,
  teruel: 44,
  zaragoza: 50,
  asturias: 33,
  baleares: 7,
  las_palmas: 35,
  santacruzdetenerife: 38,
  cantabria: 39,
  albacete: 2,
  ciudadreal: 13,
  cuenca: 16,
  guadalajara: 19,
  toledo: 45,
  avila: 5,
  burgos: 9,
  leon: 24,
  palencia: 34,
  salamanca: 37,
  segovia: 40,
  soria: 42,
  valladolid: 47,
  zamora: 49,
  badajoz: 6,
  caceres: 10,
  acoruna: 15,
  lugo: 27,
  ourense: 32,
  pontevedra: 36,
  madrid: 28,
  murcia: 30,
  navarra: 31,
  alava: 1,
  gipuzkoa: 20,
  bizkaia: 48,
  alicante: 3,
  castellon: 12,
  valencia: 46,
  barcelona: 8,
  girona: 17,
  lleida: 25,
  tarragona: 43,
  rioja: 26,
  ceuta: 51,
  melilla: 52,
};

const TITLE_BY_TIPOLOGIA = {
  piso: 1,
  casa: 2,
  chalet: 3,
  atico: 4,
  duplex: 5,
  estudio: 6,
};

function clean(s) {
  return String(s ?? "").replace(/\s+/g, " ").trim();
}

function tipoFromTipologia(tipologia) {
  const t = String(tipologia ?? "").toLowerCase();
  if (t.includes("chalet") || t.includes("casa") || t.includes("adosado")) return "chalet";
  if (t.includes("atico") || t.includes("ático")) return "atico";
  if (t.includes("duplex") || t.includes("dúplex")) return "duplex";
  if (t.includes("estudio")) return "estudio";
  if (t.includes("local")) return "local";
  if (t.includes("garaje")) return "garaje";
  if (t.includes("trastero")) return "trastero";
  return "piso";
}

function slug(s) {
  return String(s ?? "")
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

/** Busca viviendas en venta en una provincia (paginado). */
export async function searchAltamira({ idProvincia, pagina = 1, limite = 12, idTipologia = 1 }) {
  const body = {
    buscador: {
      idGestion: 1,
      idTipologia,
      idProvincia: idProvincia ?? null,
      centerLat: 40.4,
      centerLng: -3.7,
      centerZoom: 10,
      provincia: null,
      poblacion: null,
    },
    filtros: { pagina, limite },
    totalPaginacion: -1,
    googleMapsRegion: "ES",
  };
  const res = await fetch(`${BASE}/nodejs/getResultados`, {
    method: "POST",
    headers: HEADERS,
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`Altamira HTTP ${res.status}`);
  const data = await res.json();
  return {
    total: Number(data.totalResultados ?? 0),
    fichas: Array.isArray(data.minifichas) ? data.minifichas : [],
  };
}

/** Convierte una ficha de Altamira en el payload de `listings`. */
export function mapAltamiraFicha(f) {
  const price = Number(f.precio ?? 0);
  if (!Number.isFinite(price) || price < 15000) return null;
  const sqm = f.superficie != null ? Number(f.superficie) : null;
  const tipo = tipoFromTipologia(f.tipologia);
  if (["local", "garaje", "trastero"].includes(tipo)) return null;
  if (sqm != null && (sqm < 15 || sqm > 2000)) return null;

  const ref = String(f.referencia ?? f.idinmueble ?? "");
  if (!ref) return null;
  const ciudad = clean(f.poblacionurl ?? f.poblacion ?? f.titulo);
  const foto = Array.isArray(f.fotos) && f.fotos.length ? f.fotos[0].urlfotogrande ?? f.fotos[0].urlfoto : null;
  // URL real de ficha: /pre-owned/venta-{tipologia}/{provincia}/{poblacion}/{ref}/{cinmueble}/1
  const sourceUrl = `${BASE}/pre-owned/venta-${slug(f.tipologia)}/${slug(f.provinciaurl)}/${slug(ciudad)}/${ref}/${f.cinmueble ?? ""}/1`;

  return {
    externalId: ref,
    title: clean(`${f.tipologia ?? "Vivienda"} en ${ciudad}${f.calle ? ` · ${f.calle}` : ""}`).slice(0, 200),
    price,
    sqm,
    bedrooms: f.numhab != null ? Number(f.numhab) : null,
    bathrooms: f.numbanos != null ? Number(f.numbanos) : null,
    city: ciudad || null,
    ccaa: clean(f.provinciaurl) || null,
    postalCode: /^\d{5}$/.test(String(f.cp ?? "")) ? String(f.cp) : null,
    lon: f.longitud != null && Number(f.longitud) !== 0 ? Number(f.longitud) : null,
    lat: f.latitud != null && Number(f.latitud) !== 0 ? Number(f.latitud) : null,
    thumbnail: foto,
    sourceUrl,
    previousPrice:
      Number(f.precioventaanterior ?? 0) > Number(f.precio ?? 0) ? Number(f.precioventaanterior) : null,
    sellerSociety: clean(f.sociedadpropietaria) || null,
  };
}
