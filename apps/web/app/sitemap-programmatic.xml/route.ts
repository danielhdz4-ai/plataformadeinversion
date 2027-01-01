import {
  PROGRAMMATIC_SITEMAP_CHILDREN,
  programmaticSitemapIndexXml,
} from "@/lib/seo/programmatic/sitemap-xml";
import { indexableProgrammaticPathsForKinds } from "@/lib/seo/sitemap-seo";
import type { ProgrammaticPageKind } from "@/lib/seo/programmatic/registry";

export const revalidate = 86_400;

const CHILD_KINDS: Record<(typeof PROGRAMMATIC_SITEMAP_CHILDREN)[number], ProgrammaticPageKind[]> = {
  "/sitemap-programmatic-oportunidades.xml": ["oportunidades-provincia", "oportunidades-municipio"],
  "/sitemap-programmatic-pisos-banco.xml": ["pisos-banco-municipio"],
  "/sitemap-programmatic-pisos-rentables.xml": ["pisos-rentables-municipio"],
  "/sitemap-programmatic-pisos-baratos.xml": ["pisos-baratos-precio"],
};

export async function GET() {
  const now = new Date().toISOString();
  const children: string[] = [];
  for (const path of PROGRAMMATIC_SITEMAP_CHILDREN) {
    const kinds = CHILD_KINDS[path];
    const urls = await indexableProgrammaticPathsForKinds(kinds);
    if (urls.length > 0) children.push(path);
  }
  const body = programmaticSitemapIndexXml(children, now);
  return new Response(body, {
    headers: { "Content-Type": "application/xml; charset=utf-8" },
  });
}