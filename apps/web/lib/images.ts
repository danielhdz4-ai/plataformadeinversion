import generated from "./images.generated.json";

export type AmbientImageId =
  | "fachada-beige"
  | "interior-claro"
  | "interior-calido"
  | "skyline-tejados"
  | "bloques-arbolado"
  | "torre-oscura"
  | "edificio-moderno"
  | "reunion-1"
  | "reunion-2";

export type VenderImageId =
  | "solar-urbano-grua"
  | "suelo-urbanizacion-atardecer"
  | "suelo-vista-aerea-viviendas"
  | "nave-industrial-fachada"
  | "nave-estructura-metalica"
  | "naves-logisticas-aerea"
  | "locales-soportal"
  | "calle-comercial-peatonal"
  | "local-restauracion-esquina"
  | "piso-a-reformar-obra"
  | "piso-a-reformar-salon"
  | "edificio-ladrillo-balcones"
  | "edificio-patio-rehabilitar"
  | "local-cerrado-bn";

export type ImageId = AmbientImageId | VenderImageId;

export type ImageEntry = {
  id: ImageId;
  src: string;
  avif: string;
  width: number;
  height: number;
  blurDataURL: string;
  alt: string;
  /** Punto focal para `object-fit: cover` (CSS object-position). */
  objectPosition: string;
};

type Meta = { width: number; height: number; blurDataURL: string };
const meta = generated as Record<ImageId, Meta>;

const DEFINITIONS: Record<ImageId, { alt: string; objectPosition: string }> = {
  "fachada-beige": {
    alt: "Fachada alta de un bloque de viviendas en tonos beige con balcones y cielo azul",
    objectPosition: "50% 35%",
  },
  "interior-claro": {
    alt: "Piso vacío y luminoso con suelo de madera y grandes ventanales",
    objectPosition: "50% 55%",
  },
  "interior-calido": {
    alt: "Salón cálido con ventanal, suelo de madera y luz natural",
    objectPosition: "40% 50%",
  },
  "skyline-tejados": {
    alt: "Panorámica de tejados de una ciudad al atardecer",
    objectPosition: "50% 60%",
  },
  "bloques-arbolado": {
    alt: "Bloques de viviendas rodeados de arbolado en otoño",
    objectPosition: "50% 40%",
  },
  "torre-oscura": {
    alt: "Torre residencial bajo un cielo oscuro con luz lateral",
    objectPosition: "50% 55%",
  },
  "edificio-moderno": {
    alt: "Edificio residencial moderno con balcones visto desde la calle",
    objectPosition: "35% 50%",
  },
  "reunion-1": {
    alt: "Profesionales cerrando un acuerdo con un apretón de manos en una sala de reuniones",
    objectPosition: "50% 40%",
  },
  "reunion-2": {
    alt: "Dos profesionales se saludan con un apretón de manos",
    objectPosition: "40% 40%",
  },
  "solar-urbano-grua": {
    alt: "Solar urbano sin edificar con grúa y edificios al fondo",
    objectPosition: "50% 40%",
  },
  "suelo-urbanizacion-atardecer": {
    alt: "Terreno en urbanización con viales al atardecer",
    objectPosition: "50% 55%",
  },
  "suelo-vista-aerea-viviendas": {
    alt: "Vista aérea de suelo junto a una promoción de viviendas",
    objectPosition: "50% 45%",
  },
  "nave-industrial-fachada": {
    alt: "Fachada de nave industrial con ventanas",
    objectPosition: "50% 45%",
  },
  "nave-estructura-metalica": {
    alt: "Estructura metálica de una nave industrial",
    objectPosition: "45% 50%",
  },
  "naves-logisticas-aerea": {
    alt: "Vista aérea de naves logísticas en un polígono",
    objectPosition: "50% 50%",
  },
  "locales-soportal": {
    alt: "Soportal con locales comerciales a pie de calle",
    objectPosition: "50% 55%",
  },
  "calle-comercial-peatonal": {
    alt: "Calle comercial peatonal con tiendas",
    objectPosition: "70% 40%",
  },
  "local-restauracion-esquina": {
    alt: "Local comercial de hostelería con terraza en una calle",
    objectPosition: "40% 35%",
  },
  "piso-a-reformar-obra": {
    alt: "Vivienda en obra con paredes de ladrillo y escombro pendiente de reforma",
    objectPosition: "50% 50%",
  },
  "piso-a-reformar-salon": {
    alt: "Salón de una vivienda sin acabados con balconera, a medio reformar",
    objectPosition: "50% 45%",
  },
  "edificio-ladrillo-balcones": {
    alt: "Fachada de edificio residencial de ladrillo con balcones",
    objectPosition: "50% 30%",
  },
  "edificio-patio-rehabilitar": {
    alt: "Fachada interior de un edificio antiguo pendiente de rehabilitar",
    objectPosition: "50% 40%",
  },
  "local-cerrado-bn": {
    alt: "Local comercial cerrado en planta baja con rejas, en blanco y negro",
    objectPosition: "55% 60%",
  },
};

export const IMAGES = Object.fromEntries(
  (Object.keys(DEFINITIONS) as ImageId[]).map((id) => [
    id,
    {
      id,
      src: `/img/${id}.webp`,
      avif: `/img/${id}.avif`,
      width: meta[id].width,
      height: meta[id].height,
      blurDataURL: meta[id].blurDataURL,
      ...DEFINITIONS[id],
    } satisfies ImageEntry,
  ])
) as Record<ImageId, ImageEntry>;

export function ogImageUrl(id: ImageId): string {
  return IMAGES[id].src;
}

/** Imágenes de interior usadas cuando un anuncio no tiene foto válida. */
export const LISTING_FALLBACK_IDS: ImageId[] = ["interior-claro", "interior-calido"];

/**
 * Imágenes estáticas (/img, /brand) y el proxy de anuncios ya vienen listas para CDN.
 * Evita `/_next/image` y la cuota de Image Optimization de Vercel (Hobby ≈ 5K/mes).
 */
export function imageSkipVercelOptimizer(src: string | null | undefined): boolean {
  if (!src) return false;
  return (
    src.startsWith("/api/image-proxy") ||
    src.startsWith("/img/") ||
    src.startsWith("/brand/")
  );
}

export function listingFallbackImage(seed: string): ImageEntry {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  return IMAGES[LISTING_FALLBACK_IDS[h % LISTING_FALLBACK_IDS.length]];
}

const PROVINCE_IDS: ImageId[] = ["bloques-arbolado", "fachada-beige"];

/** Rotación determinista por hash del slug (landings de provincia). */
export function provinceImage(slug: string): ImageEntry {
  let h = 0;
  for (let i = 0; i < slug.length; i++) h = (h * 31 + slug.charCodeAt(i)) >>> 0;
  return IMAGES[PROVINCE_IDS[h % PROVINCE_IDS.length]];
}