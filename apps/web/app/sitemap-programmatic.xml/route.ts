import { indexableProgrammaticPaths } from "@/lib/seo/sitemap-seo";
import { SITE_URL } from "@/lib/site";

export const revalidate = 86_400;

export async function GET() {
  const paths = await indexableProgrammaticPaths();
  const now = new Date().toISOString();
  const body = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${paths
  .map(
    (path) => `  <url>
    <loc>${SITE_URL}${path}</loc>
    <lastmod>${now}</lastmod>
    <changefreq>daily</changefreq>
    <priority>0.75</priority>
  </url>`
  )
  .join("\n")}
</urlset>`;
  return new Response(body, {
    headers: { "Content-Type": "application/xml; charset=utf-8" },
  });
}