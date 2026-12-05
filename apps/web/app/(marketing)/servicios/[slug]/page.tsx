import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { SectionShell } from "@/components/ui/SectionShell";
import { FinalCta } from "@/components/marketing/FinalCta";
import { JsonLd } from "@/components/marketing/JsonLd";
import { PageHero } from "@/components/marketing/PageHero";
import { Reveal } from "@/components/marketing/Reveal";
import { RelatedLinks } from "@/components/marketing/RelatedLinks";
import { ServiceVisual } from "@/components/marketing/ServiceVisual";
import { SERVICES } from "@/lib/marketing/copy";
import { loadOpportunities } from "@/lib/marketing/snapshot";
import { absoluteUrl, pageMetadata } from "@/lib/seo";

export const revalidate = 3600;

type Params = { slug: string };

export function generateStaticParams(): Params[] {
  return SERVICES.map((s) => ({ slug: s.slug }));
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { slug } = await params;
  const s = SERVICES.find((x) => x.slug === slug);
  if (!s) return {};
  return pageMetadata({ title: s.seoTitle, description: s.seoDescription, path: `/servicios/${s.slug}` });
}

export default async function ServicioPage({ params }: { params: Promise<Params> }) {
  const { slug } = await params;
  if (slug === "calculadora-rentabilidad") {
    redirect("/herramientas/calculadora-rentabilidad-alquiler");
  }
  const idx = SERVICES.findIndex((x) => x.slug === slug);
  if (idx < 0) notFound();
  const s = SERVICES[idx];
  const cards = await loadOpportunities({ priceMax: 350_000, limit: 8, perCity: 2 });
  const related = SERVICES.filter((x) => x.slug !== s.slug)
    .slice(idx % 4, (idx % 4) + 3)
    .map((x) => ({ href: `/servicios/${x.slug}`, title: x.title, text: x.summary }));
  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Service",
          name: s.title,
          description: s.seoDescription,
          provider: { "@type": "Organization", name: "Radar Inversión", url: absoluteUrl("/") },
          areaServed: "ES",
        }}
      />
      <PageHero
        eyebrow={s.kicker}
        title={s.title}
        intro={s.summary}
        crumbs={[
          { name: "Servicios", path: "/servicios" },
          { name: s.title, path: `/servicios/${s.slug}` },
        ]}
        updated="29 de noviembre de 2026"
      >
        <div className="mt-8 flex flex-wrap gap-3">
          <Button href="/registro">Crear cuenta gratis</Button>
          <Button href="/precios" variant="secondary">
            Ver planes
          </Button>
        </div>
      </PageHero>
      <SectionShell variant="light" labelledBy="svc-detail">
        <div className="grid items-center gap-12 lg:grid-cols-2 lg:gap-20">
          <Reveal>
            <h2 id="svc-detail" className="font-heading text-title font-medium">
              Qué incluye
            </h2>
            <p className="mt-4 text-[var(--ds-mute)]">{s.description}</p>
            <ul className="mt-6 space-y-3">
              {s.points.map((p) => (
                <li key={p} className="flex gap-3">
                  <span aria-hidden="true" className="mt-3 h-px w-3 shrink-0 bg-[var(--ds-fg)]" />
                  <span>{p}</span>
                </li>
              ))}
            </ul>
            <ul className="mt-8 grid max-w-md grid-cols-2 gap-4 border-y border-[var(--ds-line-strong)] py-4">
              {s.facts.map((f) => (
                <li key={f} className="text-sm font-medium">
                  {f}
                </li>
              ))}
            </ul>
          </Reveal>
          <Reveal delay={0.1}>
            <ServiceVisual visual={s.visual} cards={cards} />
          </Reveal>
        </div>
      </SectionShell>
      <RelatedLinks title="Otros servicios" variant="dark" links={related} />
      <FinalCta />
    </>
  );
}
