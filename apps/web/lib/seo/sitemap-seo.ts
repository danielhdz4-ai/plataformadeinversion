import { BANK_PROVINCE_LANDINGS } from "@/lib/marketing/pisos-banco-seo";
import { countShowcaseVerified } from "@/lib/marketing/showcase-verified.server";
import { shouldIndexSeoLanding } from "@/lib/seo/launch";

const STATIC_SEO_PATHS = [
  "/pisos-de-banco",
  "/como-saber-si-un-piso-esta-por-debajo-de-mercado",
  "/herramientas/calculadora-rentabilidad-alquiler",
  "/plataforma-para-invertir-en-pisos",
] as const;

export async function indexableSeoPaths(): Promise<string[]> {
  const out: string[] = [];
  const hubVerified = await countShowcaseVerified({ bankOnly: true });
  if (shouldIndexSeoLanding(hubVerified)) out.push("/pisos-de-banco");

  for (const p of BANK_PROVINCE_LANDINGS) {
    const n = await countShowcaseVerified({
      bankOnly: true,
      ccaa: p.ccaa,
      postalPrefix: p.postalPrefix,
    });
    if (shouldIndexSeoLanding(n)) out.push(`/pisos-de-banco/${p.slug}`);
  }

  const national = await countShowcaseVerified({});
  if (shouldIndexSeoLanding(national)) {
    for (const path of STATIC_SEO_PATHS) {
      if (path !== "/pisos-de-banco" && !out.includes(path)) out.push(path);
    }
  }
  return out;
}