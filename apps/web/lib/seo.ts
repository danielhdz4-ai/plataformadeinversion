import type { Metadata } from "next";
import type { ImageId } from "@/lib/images";
import { ogImageUrl } from "@/lib/images";
import { PLAN_LIST } from "@/lib/plans";
import { SITE_URL } from "@/lib/site";

export const SITE_NAME = "Radar Inversión";

export function absoluteUrl(path: string): string {
  return `${SITE_URL}${path === "/" ? "" : path}`;
}

/** Metadatos estándar: título ≤ 60, descripción ≤ 155, canónica absoluta, OG y Twitter. */
export function pageMetadata(opts: {
  title: string;
  description: string;
  path: string;
  noindex?: boolean;
  follow?: boolean;
  absoluteTitle?: boolean;
  ogImageId?: ImageId;
}): Metadata {
  const url = absoluteUrl(opts.path);
  const title = opts.absoluteTitle ? { absolute: opts.title } : opts.title;
  const ogImage = opts.ogImageId ? absoluteUrl(ogImageUrl(opts.ogImageId)) : undefined;
  return {
    title,
    description: opts.description,
    alternates: { canonical: url },
    robots: opts.noindex
      ? { index: false, follow: opts.follow ?? true }
      : { index: true, follow: true },
    openGraph: {
      type: "website",
      url,
      siteName: SITE_NAME,
      locale: "es_ES",
      title: opts.title,
      description: opts.description,
      ...(ogImage ? { images: [{ url: ogImage }] } : {}),
    },
    twitter: {
      card: "summary_large_image",
      title: opts.title,
      description: opts.description,
      ...(ogImage ? { images: [ogImage] } : {}),
    },
  };
}

export function organizationLd() {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: SITE_NAME,
    url: SITE_URL,
    logo: absoluteUrl("/brand/isotipo.png"),
  };
}

export function websiteLd() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: SITE_NAME,
    url: SITE_URL,
    inLanguage: "es-ES",
  };
}

export function softwareApplicationLd() {
  return {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: SITE_NAME,
    applicationCategory: "BusinessApplication",
    operatingSystem: "Web",
    url: SITE_URL,
    offers: PLAN_LIST.map((p) => ({
      "@type": "Offer",
      name: p.name,
      price: String(p.priceMonthlyEur),
      priceCurrency: "EUR",
      url: absoluteUrl("/precios"),
      category: "Suscripción mensual",
    })),
  };
}

export function breadcrumbLd(items: { name: string; path: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((it, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: it.name,
      item: absoluteUrl(it.path),
    })),
  };
}

export function faqPageLd(faqs: { q: string; a: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map(({ q, a }) => ({
      "@type": "Question",
      name: q,
      acceptedAnswer: { "@type": "Answer", text: a },
    })),
  };
}

export function serviceLd(opts: {
  name: string;
  description: string;
  path: string;
  areaServed?: string;
  useRealEstateAgent?: boolean;
}) {
  const provider: Record<string, unknown> = {
    "@type": "Organization",
    name: SITE_NAME,
    url: absoluteUrl("/"),
  };
  return {
    "@context": "https://schema.org",
    "@type": opts.useRealEstateAgent ? "RealEstateAgent" : "Service",
    name: opts.name,
    description: opts.description,
    url: absoluteUrl(opts.path),
    serviceType: opts.name,
    areaServed: opts.areaServed ?? "Barcelona y área metropolitana, España",
    provider,
  };
}

export function articleLd(opts: {
  title: string;
  description: string;
  path: string;
  updated: string;
  published?: string;
  image?: string;
}) {
  const published = opts.published ?? opts.updated;
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: opts.title,
    description: opts.description,
    mainEntityOfPage: absoluteUrl(opts.path),
    datePublished: published,
    dateModified: opts.updated,
    inLanguage: "es-ES",
    ...(opts.image ? { image: [opts.image] } : {}),
    author: { "@type": "Organization", name: SITE_NAME },
    publisher: { "@type": "Organization", name: SITE_NAME, logo: { "@type": "ImageObject", url: absoluteUrl("/brand/isotipo.png") } },
  };
}

export function faqLd(items: { q: string; a: string }[], path: string) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: { "@type": "Answer", text: item.a },
    })),
    url: absoluteUrl(path),
  };
}
