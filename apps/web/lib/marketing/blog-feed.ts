import { GUIDES, GUIDE_CATEGORIES, blogHref, type Guide } from "@/lib/marketing/guides";
import { coverImageForSlug } from "@/lib/marketing/blog-cover-images";

export type BlogCard = {
  slug: string;
  href: string;
  title: string;
  excerpt: string;
  category: string;
  categoryLabel: string;
  publishedAt: string;
  imageUrl: string;
};

const FALLBACK_PUBLISHED: Partial<Record<string, string>> = {
  "que-es-el-roi-inmobiliario": "2026-09-18",
  "valoracion-notarial-vs-tasacion": "2026-09-10",
  "itp-por-comunidad-autonoma": "2026-08-22",
};

function guideToCard(g: Guide): BlogCard {
  const cat = GUIDE_CATEGORIES[g.category];
  return {
    slug: g.slug,
    href: blogHref(g),
    title: g.title,
    excerpt: g.description,
    category: g.category,
    categoryLabel: cat?.name ?? g.category,
    publishedAt: g.publishedAt ?? FALLBACK_PUBLISHED[g.slug] ?? "2026-09-01",
    imageUrl: g.coverImage ?? coverImageForSlug(g.slug) ?? "/marketing/blog/pexels-fotografiagmazg-9826456.jpg",
  };
}

/** Artículos para listados del blog (ordenados por fecha). */
export function latestBlogPosts(limit = 24): BlogCard[] {
  return [...GUIDES]
    .map(guideToCard)
    .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt))
    .slice(0, limit);
}