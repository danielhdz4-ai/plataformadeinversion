import generated from "./images.generated.json";

export type ImageId =
  | "fachada-beige"
  | "interior-claro"
  | "interior-calido"
  | "skyline-tejados"
  | "bloques-arbolado"
  | "torre-oscura"
  | "edificio-moderno"
  | "reunion-1"
  | "reunion-2";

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

/** Imágenes de interior usadas cuando un anuncio no tiene foto válida. */
export const LISTING_FALLBACK_IDS: ImageId[] = ["interior-claro", "interior-calido"];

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
