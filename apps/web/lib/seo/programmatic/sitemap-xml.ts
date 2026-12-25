import { SITE_URL } from "@/lib/site";

export function programmaticUrlsetXml(paths: string[], lastmod: string): string {
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${paths
  .map(
    (path) => `  <url>
    <loc>${SITE_URL}${path}</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>daily</changefreq>
    <priority>0.75</priority>
  </url>`
  )
  .join("\n")}
</urlset>`;
}

export function programmaticSitemapIndexXml(childSitemapPaths: string[], lastmod: string): string {
  return `<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${childSitemapPaths
  .map(
    (path) => `  <sitemap>
    <loc>${SITE_URL}${path}</loc>
    <lastmod>${lastmod}</lastmod>
  </sitemap>`
  )
  .join("\n")}
</sitemapindex>`;
}

export const PROGRAMMATIC_SITEMAP_CHILDREN = [
  "/sitemap-programmatic-oportunidades.xml",
  "/sitemap-programmatic-pisos-banco.xml",
  "/sitemap-programmatic-pisos-rentables.xml",
  "/sitemap-programmatic-pisos-baratos.xml",
] as const;