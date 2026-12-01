import { GUIDES, GUIDE_CATEGORIES, blogHref, type Guide } from "@/lib/marketing/guides";

export type BlogCard = {
  slug: string;
  href: string;
  title: string;
  excerpt: string;
  category: string;
  categoryLabel: string;
  publishedAt: string;
  /** Ruta pública de imagen (unsplash o /images). */
  imageUrl: string;
};

const BLOG_IMAGES: Record<string, string> = {
  "comprar-piso-ocupado": "https://images.unsplash.com/photo-1560518883-ce09059eeffa?w=800&q=80",
  "tasacion-judicial-subasta": "https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=800&q=80",
  "subastas-no-judiciales": "https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?w=800&q=80",
  "que-es-el-roi-inmobiliario": "https://images.unsplash.com/photo-1560520030-8a229785f41d?w=800&q=80",
  "como-valorar-un-piso-para-invertir": "https://images.unsplash.com/photo-1582268611958-ebfd161ef9cf?w=800&q=80",
  "itp-por-comunidad-autonoma": "https://images.unsplash.com/photo-1450101499163-c8848c66ca85?w=800&q=80",
  "valoracion-notarial-vs-tasacion": "https://images.unsplash.com/photo-1560518883-ce09059eeffa?w=800&q=80",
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
    imageUrl: g.coverImage ?? BLOG_IMAGES[g.slug] ?? BLOG_IMAGES["que-es-el-roi-inmobiliario"]!,
  };
}

/** Artículos para bloque «Últimos artículos» en inicio (ordenados por fecha). */
export function latestBlogPosts(limit = 6): BlogCard[] {
  const featuredSlugs = [
    "comprar-piso-ocupado",
    "tasacion-judicial-subasta",
    "subastas-no-judiciales",
    "que-es-el-roi-inmobiliario",
    "valoracion-notarial-vs-tasacion",
    "itp-por-comunidad-autonoma",
  ];
  const picked = featuredSlugs
    .map((slug) => GUIDES.find((g) => g.slug === slug))
    .filter((g): g is Guide => Boolean(g));
  const rest = GUIDES.filter((g) => !featuredSlugs.includes(g.slug));
  return [...picked, ...rest].map(guideToCard).sort((a, b) => b.publishedAt.localeCompare(a.publishedAt)).slice(0, limit);
}