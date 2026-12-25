import {
  PROGRAMMATIC_SITEMAP_CHILDREN,
  programmaticSitemapIndexXml,
} from "@/lib/seo/programmatic/sitemap-xml";

export const revalidate = 86_400;

export async function GET() {
  const now = new Date().toISOString();
  const body = programmaticSitemapIndexXml([...PROGRAMMATIC_SITEMAP_CHILDREN], now);
  return new Response(body, {
    headers: { "Content-Type": "application/xml; charset=utf-8" },
  });
}