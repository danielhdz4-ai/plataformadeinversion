import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { FinalCta } from "@/components/marketing/FinalCta";
import { JsonLd } from "@/components/marketing/JsonLd";
import { PageHero } from "@/components/marketing/PageHero";
import { Prose } from "@/components/marketing/Prose";
import { RelatedLinks } from "@/components/marketing/RelatedLinks";
import { GUIDES, GUIDE_CATEGORIES, findGuide, guideHref } from "@/lib/marketing/guides";
import { articleLd, pageMetadata } from "@/lib/seo";

type Params = { categoria: string; slug: string };

const UPDATED_ISO = "2026-11-29";

export function generateStaticParams(): Params[] {
  return GUIDES.map((g) => ({ categoria: g.category, slug: g.slug }));
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { categoria, slug } = await params;
  const g = findGuide(categoria, slug);
  if (!g) return {};
  return pageMetadata({ title: g.seoTitle, description: g.description, path: guideHref(g) });
}

export default async function GuiaPage({ params }: { params: Promise<Params> }) {
  const { categoria, slug } = await params;
  const g = findGuide(categoria, slug);
  if (!g) notFound();
  const cat = GUIDE_CATEGORIES[g.category];
  const related = g.related
    .map((s) => GUIDES.find((x) => x.slug === s))
    .filter((x): x is NonNullable<typeof x> => Boolean(x))
    .map((x) => ({ href: guideHref(x), title: x.title }));
  return (
    <>
      <JsonLd
        data={articleLd({
          title: g.title,
          description: g.description,
          path: guideHref(g),
          updated: UPDATED_ISO,
        })}
      />
      <PageHero
        eyebrow={cat.name}
        title={g.title}
        intro={g.intro}
        crumbs={[
          { name: "Guías", path: "/guias" },
          { name: cat.name, path: `/guias/${g.category}` },
          { name: g.title, path: guideHref(g) },
        ]}
        updated="29 de noviembre de 2026"
      />
      <Prose>
        {g.sections.map((s) => (
          <section key={s.h}>
            <h2>{s.h}</h2>
            {s.p?.map((t) => <p key={t}>{t}</p>)}
            {s.ul ? (
              <ul>
                {s.ul.map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ul>
            ) : null}
          </section>
        ))}
        <p>
          <strong>Aviso:</strong> contenido informativo. No constituye asesoramiento financiero, fiscal ni jurídico.
        </p>
      </Prose>
      <RelatedLinks title="Sigue leyendo" links={related} variant="dark" />
      <FinalCta />
    </>
  );
}
