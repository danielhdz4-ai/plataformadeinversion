import type { MetadataRoute } from "next";
import { GUIDES, GUIDE_CATEGORIES, guideHref } from "@/lib/marketing/guides";
import { SERVICES } from "@/lib/marketing/copy";
import { BAND_CONFIG } from "@/lib/marketing/snapshot";
import { SITE_URL } from "@/lib/site";

type Entry = { path: string; priority: number; changeFrequency: "daily" | "weekly" | "monthly" | "yearly" };

const STATIC: Entry[] = [
  { path: "", priority: 1, changeFrequency: "daily" },
  { path: "/precios", priority: 0.9, changeFrequency: "weekly" },
  { path: "/como-funciona", priority: 0.8, changeFrequency: "monthly" },
  { path: "/metodologia", priority: 0.7, changeFrequency: "monthly" },
  { path: "/fuentes-de-datos", priority: 0.6, changeFrequency: "monthly" },
  { path: "/sobre-nosotros", priority: 0.5, changeFrequency: "yearly" },
  { path: "/contacto", priority: 0.5, changeFrequency: "yearly" },
  { path: "/faq", priority: 0.6, changeFrequency: "monthly" },
  { path: "/servicios", priority: 0.8, changeFrequency: "monthly" },
  { path: "/oportunidades", priority: 0.9, changeFrequency: "daily" },
  { path: "/herramientas", priority: 0.8, changeFrequency: "monthly" },
  { path: "/herramientas/calculadora-rentabilidad-alquiler", priority: 0.8, changeFrequency: "monthly" },
  { path: "/herramientas/calculadora-itp", priority: 0.8, changeFrequency: "monthly" },
  { path: "/herramientas/calculadora-gastos-compra", priority: 0.7, changeFrequency: "monthly" },
  { path: "/guias", priority: 0.8, changeFrequency: "weekly" },
  { path: "/legal/aviso-legal", priority: 0.2, changeFrequency: "yearly" },
  { path: "/legal/privacidad", priority: 0.2, changeFrequency: "yearly" },
  { path: "/legal/cookies", priority: 0.2, changeFrequency: "yearly" },
  { path: "/legal/terminos", priority: 0.2, changeFrequency: "yearly" },
];

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  const dynamic: Entry[] = [
    ...SERVICES.map((s) => ({ path: `/servicios/${s.slug}`, priority: 0.7, changeFrequency: "monthly" as const })),
    ...Object.keys(BAND_CONFIG).map((slug) => ({ path: `/oportunidades/${slug}`, priority: 0.8, changeFrequency: "daily" as const })),
    ...Object.keys(GUIDE_CATEGORIES)
      .filter((c) => GUIDES.some((g) => g.category === c))
      .map((c) => ({ path: `/guias/${c}`, priority: 0.6, changeFrequency: "weekly" as const })),
    ...GUIDES.map((g) => ({ path: guideHref(g), priority: 0.7, changeFrequency: "monthly" as const })),
  ];
  return [...STATIC, ...dynamic].map((e) => ({
    url: `${SITE_URL}${e.path}`,
    lastModified: now,
    changeFrequency: e.changeFrequency,
    priority: e.priority,
  }));
}
