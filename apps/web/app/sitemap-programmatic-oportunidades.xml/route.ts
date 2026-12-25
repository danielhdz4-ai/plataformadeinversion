import { programmaticSitemapResponse } from "@/lib/seo/programmatic/sitemap-route";

export const revalidate = 86_400;

export async function GET() {
  return programmaticSitemapResponse(["oportunidades-provincia", "oportunidades-municipio"]);
}