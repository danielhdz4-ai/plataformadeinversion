import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BlogArticleBody } from "@/components/marketing/BlogArticleBody";
import { FinalCta } from "@/components/marketing/FinalCta";
import { JsonLd } from "@/components/marketing/JsonLd";
import { PageHero } from "@/components/marketing/PageHero";
import { RelatedLinks } from "@/components/marketing/RelatedLinks";
import {
  GUIDES,
  GUIDE_CATEGORIES,
  blogHref,
  findGuideBySlug,
  type Guide,
} from "@/lib/marketing/guides";
import { absoluteUrl, articleLd, faqLd, pageMetadata } from "@/lib/seo";

type Params = { slug: string };

function formatDisplayDate(iso?: string) {
  if (!iso) return undefined;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return undefined;
  return d.toLocaleDateString("es-ES", { day: "numeric", month: "long", year: "numeric" });
}

export function generateStaticParams(): Params[] {
  return GUIDES.map((g) => ({ slug: g.slug }));
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { slug } = await params;
  const g = findGuideBySlug(slug);
  if (!g) return {};
  const meta = pageMetadata({
    title: g.seoTitle,
    description: g.description,
    path: blogHref(g),
  });
  if (g.coverImage) {
    const ogCover = absoluteUrl(g.coverImage);
    return {
      ...meta,
      openGraph: {
        ...meta.openGraph,
        type: "article",
        images: [{ url: ogCover, alt: g.title }],
      },
      twitter: {
        ...meta.twitter,
        card: "summary_large_image",
        images: [ogCover],
      },
    };
  }
  return meta;
}

export default async function BlogArticlePage({ params }: { params: Promise<Params> }) {
  const { slug } = await params;
  const g = findGuideBySlug(slug);
  if (!g) notFound();
  const cat = GUIDE_CATEGORIES[g.category];
  const path = blogHref(g);
  const updated = g.publishedAt ?? "2026-11-29";
  const related = g.related
    .map((s) => GUIDES.find((x) => x.slug === s))
    .filter((x): x is Guide => Boolean(x))
    .map((x) => ({ href: blogHref(x), title: x.title }));

  return (
    <>
      <JsonLd
        data={articleLd({
          title: g.title,
          description: g.description,
          path,
          updated,
          published: g.publishedAt,
          image: g.coverImage ? absoluteUrl(g.coverImage) : undefined,
        })}
      />
      {g.faq?.length ? <JsonLd data={faqLd(g.faq, path)} /> : null}
      <PageHero
        eyebrow={cat.name}
        title={g.title}
        intro={g.intro}
        crumbs={[
          { name: "Blog", path: "/blog" },
          { name: g.title, path },
        ]}
        updated={formatDisplayDate(g.publishedAt) ?? "29 de noviembre de 2026"}
      />
      <BlogArticleBody guide={g} />
      <RelatedLinks title="Sigue leyendo" links={related} variant="dark" />
      <FinalCta />
    </>
  );
}