import type { MetadataRoute } from "next";
import { PROGRAMMATIC_SITEMAP_CHILDREN } from "@/lib/seo/programmatic/sitemap-xml";
import { SITE_URL } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/app/", "/api/", "/auth/"] }],
    sitemap: [
      `${SITE_URL}/sitemap.xml`,
      `${SITE_URL}/sitemap-programmatic.xml`,
      ...PROGRAMMATIC_SITEMAP_CHILDREN.map((p) => `${SITE_URL}${p}`),
    ],
    host: SITE_URL,
  };
}

