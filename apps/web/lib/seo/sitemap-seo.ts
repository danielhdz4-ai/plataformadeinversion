import { BANK_PROVINCE_LANDINGS } from "@/lib/marketing/pisos-banco-seo";
import { countShowcaseVerified } from "@/lib/marketing/showcase-verified.server";
import { isSeoLaunchEnabled, SEO_LOCAL_INDEX_MIN_VERIFIED } from "@/lib/seo/launch";

const STATIC_SEO_PATHS = [
  "/pisos-de-banco",
  "/como-saber-si-un-piso-esta-por-debajo-de-mercado",
  "/herramientas/calculadora-rentabilidad-alquiler",
  "/plataforma-para-invertir-en-pisos",
] as const;

/** URLs L1–L5 en sitemap cuando el lanzamiento SEO está activo. */
export async function indexableSeoPaths(): Promise<string[]> {
  if (!isSeoLaunchEnabled()) return [];
  const provinces: string[] = [];
  for (const p of BANK_PROVINCE_LANDINGS) {
    const n = await countShowcaseVerified({
      bankOnly: true,
      postalPrefix: p.postalPrefix,
    });
    if (n >= SEO_LOCAL_INDEX_MIN_VERIFIED) {
      provinces.push(`/pisos-de-banco/${p.slug}`);
    }
  }
  return [...STATIC_SEO_PATHS, ...provinces];
}