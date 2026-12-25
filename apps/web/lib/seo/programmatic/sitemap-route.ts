import type { ProgrammaticPageKind } from "@/lib/seo/programmatic/registry";
import { programmaticUrlsetXml } from "@/lib/seo/programmatic/sitemap-xml";
import { indexableProgrammaticPathsForKinds } from "@/lib/seo/sitemap-seo";

export async function programmaticSitemapResponse(kinds: ProgrammaticPageKind[]): Promise<Response> {
  const paths = await indexableProgrammaticPathsForKinds(kinds);
  const now = new Date().toISOString();
  const body = programmaticUrlsetXml(paths, now);
  return new Response(body, {
    headers: { "Content-Type": "application/xml; charset=utf-8" },
  });
}