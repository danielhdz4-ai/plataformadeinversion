import { BANK_PROVINCE_LANDINGS } from "@/lib/marketing/pisos-banco-seo";
import { isSeoLaunchEnabled } from "@/lib/seo/launch";

const STATIC_SEO_PATHS = [
  "/pisos-de-banco",
  "/como-saber-si-un-piso-esta-por-debajo-de-mercado",
  "/herramientas/calculadora-rentabilidad-alquiler",
  "/plataforma-para-invertir-en-pisos",
] as const;

/** URLs L1–L5 en sitemap cuando el lanzamiento SEO está activo (default: sí). */
export async function indexableSeoPaths(): Promise<string[]> {
  if (!isSeoLaunchEnabled()) return [];
  const provinces = BANK_PROVINCE_LANDINGS.map((p) => `/pisos-de-banco/${p.slug}`);
  return [...STATIC_SEO_PATHS, ...provinces.filter((p) => p !== "/pisos-de-banco")];
}