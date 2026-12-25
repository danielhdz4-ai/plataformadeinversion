import { CAPTURE_LANDING_SLUGS, captureLandingPath } from "@/lib/marketing/capture-landings";
import { BANK_PROVINCE_LANDINGS } from "@/lib/marketing/pisos-banco-seo";
import { countShowcaseVerified } from "@/lib/marketing/showcase-verified.server";
import { isSeoLaunchEnabled, SEO_LOCAL_INDEX_MIN_VERIFIED } from "@/lib/seo/launch";
import {
  getProgrammaticRegistry,
  type ProgrammaticPageKind,
} from "@/lib/seo/programmatic/registry";

export const STATIC_SEO_PATHS = [
  "/pisos-de-banco",
  "/como-saber-si-un-piso-esta-por-debajo-de-mercado",
  "/herramientas/calculadora-rentabilidad-alquiler",
  "/plataforma-para-invertir-en-pisos",
] as const;

/** Rutas L1–L5 + provincias (no deben estar en sitemap si SEO_LAUNCH=off). */
export function isSeoLandingPath(path: string): boolean {
  if (STATIC_SEO_PATHS.includes(path as (typeof STATIC_SEO_PATHS)[number])) return true;
  if (path.startsWith("/pisos-de-banco/")) return true;
  if (path.startsWith("/pisos-rentables/")) return true;
  if (path.startsWith("/pisos-baratos/")) return true;
  if (/^\/oportunidades\/[a-z-]+\/[a-z0-9-]+$/.test(path)) return true;
  return false;
}

export async function indexableProgrammaticPaths(): Promise<string[]> {
  const { pages } = await getProgrammaticRegistry();
  return pages.filter((p) => p.indexable).map((p) => p.path);
}

export async function indexableProgrammaticPathsForKinds(
  kinds: ProgrammaticPageKind[]
): Promise<string[]> {
  const { pages } = await getProgrammaticRegistry();
  const allowed = new Set(kinds);
  return pages.filter((p) => p.indexable && allowed.has(p.kind)).map((p) => p.path);
}

/** Landings de captación: indexables y en sitemap aunque `SEO_LAUNCH=off`. */
export const CAPTURE_SEO_PATHS = CAPTURE_LANDING_SLUGS.map((slug) => captureLandingPath(slug));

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
  const programmatic = await indexableProgrammaticPaths();
  return [...STATIC_SEO_PATHS, ...provinces, ...programmatic];
}