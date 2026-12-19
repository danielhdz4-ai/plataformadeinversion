import Link from "next/link";
import { BlogInvestCta } from "@/components/marketing/BlogInvestCta";
import { FinalCta } from "@/components/marketing/FinalCta";
import { PageHero } from "@/components/marketing/PageHero";
import { latestBlogPosts } from "@/lib/marketing/blog-feed";
import { GUIDE_CATEGORIES } from "@/lib/marketing/guides";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Blog de inversión inmobiliaria y Radar Inversión",
  description:
    "Qué es Radar Inversión, cómo encontrar buenas oportunidades y guías sobre rentabilidad, fiscalidad y compra de vivienda en España.",
  path: "/blog",
});

function formatBlogDate(iso: string) {
  return new Date(iso).toLocaleDateString("es-ES", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export default function BlogPage() {
  const posts = latestBlogPosts(24);
  return (
    <>
      <PageHero
        eyebrow="Blog"
        title="Invertir en vivienda con método (y con radar)"
        intro="Artículos sobre rentabilidad, fiscalidad y compra, más piezas clave sobre qué es Radar Inversión y cómo priorizar buenas inversiones inmobiliarias con datos comparables."
        crumbs={[{ name: "Blog", path: "/blog" }]}
        updated="19 de diciembre de 2026"
      />
      <div className="mx-auto max-w-6xl px-4 py-14 md:py-20">
        <BlogInvestCta />
        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {posts.map((p) => (
            <Link
              key={p.slug}
              href={p.href}
              className="flex flex-col overflow-hidden rounded-2xl border border-[var(--ds-line-strong)] bg-[var(--ds-surface)] transition hover:border-[var(--ds-accent-line)]"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={p.imageUrl} alt="" className="h-44 w-full object-cover" loading="lazy" />
              <div className="flex flex-1 flex-col gap-2 p-5">
                <p className="text-xs font-semibold uppercase tracking-wide text-[var(--ds-mute)]">
                  {GUIDE_CATEGORIES[p.category]?.name ?? p.categoryLabel} · {formatBlogDate(p.publishedAt)}
                </p>
                <h2 className="font-heading text-lg font-medium leading-snug">{p.title}</h2>
                <p className="text-sm text-[var(--ds-mute)]">{p.excerpt}</p>
              </div>
            </Link>
          ))}
        </div>
        <p className="mt-10 text-center text-sm text-[var(--ds-mute)]">
          También puedes explorar las{" "}
          <Link
            href="/captacion/primer-piso-inversion"
            className="font-semibold text-[var(--ds-accent)] underline-offset-2 hover:underline"
          >
            landings de captación
          </Link>{" "}
          o todas las guías en{" "}
          <Link href="/guias" className="font-semibold text-[var(--ds-accent)] underline-offset-2 hover:underline">
            /guias
          </Link>
          .
        </p>
      </div>
      <FinalCta />
    </>
  );
}