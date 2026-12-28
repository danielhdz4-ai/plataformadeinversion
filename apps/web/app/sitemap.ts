import type { MetadataRoute } from "next";
import { BARCELONA_CAPTURE_LANDINGS, barcelonaCapturePath } from "@/content/vender-barcelona-capture";
import { VENDER_BARCELONA, ASSET_TYPES } from "@/content/vender";
import { GUIDES, GUIDE_CATEGORIES, blogHref } from "@/lib/marketing/guides";
import { SERVICES } from "@/lib/marketing/copy";
import { BAND_CONFIG } from "@/lib/marketing/snapshot";
import { CAPTURE_SEO_PATHS, indexableSeoPaths, isSeoLandingPath } from "@/lib/seo/sitemap-seo";
import { isSeoLaunchEnabled } from "@/lib/seo/launch";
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
  { path: "/vender", priority: 0.85, changeFrequency: "weekly" },
  { path: VENDER_BARCELONA.path, priority: 0.8, changeFrequency: "weekly" },
  ...BARCELONA_CAPTURE_LANDINGS.map((l) => ({
    path: barcelonaCapturePath(l.slug),
    priority: 0.78,
    changeFrequency: "weekly" as const,
  })),
  { path: "/inversores-patrimoniales", priority: 0.6, changeFrequency: "monthly" },
  ...ASSET_TYPES.map((a) => ({ path: `/vender/${a.slug}`, priority: 0.75, changeFrequency: "monthly" as const })),
  { path: "/faq", priority: 0.6, changeFrequency: "monthly" },
  { path: "/servicios", priority: 0.8, changeFrequency: "monthly" },
  { path: "/oportunidades", priority: 0.9, changeFrequency: "daily" },
  { path: "/herramientas", priority: 0.8, changeFrequency: "monthly" },
  { path: "/herramientas/calculadora-rentabilidad-alquiler", priority: 0.8, changeFrequency: "monthly" },
  { path: "/herramientas/calculadora-itp", priority: 0.8, changeFrequency: "monthly" },
  { path: "/herramientas/calculadora-gastos-compra", priority: 0.7, changeFrequency: "monthly" },
  { path: "/guias", priority: 0.8, changeFrequency: "weekly" },
  { path: "/blog", priority: 0.85, changeFrequency: "weekly" },
  { path: "/legal/aviso-legal", priority: 0.2, changeFrequency: "yearly" },
  { path: "/legal/privacidad", priority: 0.2, changeFrequency: "yearly" },
  { path: "/legal/cookies", priority: 0.2, changeFrequency: "yearly" },
  { path: "/legal/terminos", priority: 0.2, changeFrequency: "yearly" },
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const seoPaths = await indexableSeoPaths();
  const seoEntries: Entry[] = seoPaths.map((path) => ({
    path,
    priority: path.includes("pisos-de-banco") ? 0.85 : 0.8,
    changeFrequency: "weekly" as const,
  }));
  const captureEntries: Entry[] = CAPTURE_SEO_PATHS.map((path) => ({
    path,
    priority: 0.8,
    changeFrequency: "weekly" as const,
  }));
  const dynamic: Entry[] = [
    ...captureEntries,
    ...SERVICES.filter((s) => s.slug !== "calculadora-rentabilidad").map((s) => ({
      path: `/servicios/${s.slug}`,
      priority: 0.7,
      changeFrequency: "monthly" as const,
    })),
    ...Object.keys(BAND_CONFIG).map((slug) => ({ path: `/oportunidades/${slug}`, priority: 0.8, changeFrequency: "daily" as const })),
    ...Object.keys(GUIDE_CATEGORIES)
      .filter((c) => GUIDES.some((g) => g.category === c))
      .map((c) => ({ path: `/guias/${c}`, priority: 0.6, changeFrequency: "weekly" as const })),
    ...GUIDES.map((g) => ({ path: blogHref(g), priority: 0.75, changeFrequency: "monthly" as const })),
  ];
  const seen = new Set<string>();
  const seoLaunch = isSeoLaunchEnabled();
  const merged = [...STATIC, ...dynamic, ...seoEntries].filter((e) => {
    if (!seoLaunch && isSeoLandingPath(e.path)) return false;
    if (seen.has(e.path)) return false;
    seen.add(e.path);
    return true;
  });
  return merged.map((e) => ({
    url: `${SITE_URL}${e.path}`,
    lastModified: now,
    changeFrequency: e.changeFrequency,
    priority: e.priority,
  }));
}
