import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SectionShell } from "@/components/ui/SectionShell";
import { Disclaimer } from "@/components/marketing/Disclaimer";
import { FinalCta } from "@/components/marketing/FinalCta";
import { MarketingCard } from "@/components/marketing/OpportunityModal";
import { PageHero } from "@/components/marketing/PageHero";
import { RelatedLinks } from "@/components/marketing/RelatedLinks";
import { Reveal } from "@/components/marketing/Reveal";
import { BAND_CONFIG, loadOpportunities } from "@/lib/marketing/snapshot";
import { pageMetadata } from "@/lib/seo";

export const revalidate = 3600;

type Params = { slug: string };

export function generateStaticParams(): Params[] {
  return Object.keys(BAND_CONFIG).map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { slug } = await params;
  const b = BAND_CONFIG[slug];
  if (!b) return {};
  return pageMetadata({ title: b.title, description: b.description, path: `/oportunidades/${b.slug}` });
}

export default async function BandPage({ params }: { params: Promise<Params> }) {
  const { slug } = await params;
  const band = BAND_CONFIG[slug];
  if (!band) notFound();
  const cards = await loadOpportunities({ priceMax: band.priceMax, limit: 18, perCity: 3, orderBy: band.orderBy });
  const others = Object.values(BAND_CONFIG)
    .filter((b) => b.slug !== band.slug)
    .map((b) => ({ href: `/oportunidades/${b.slug}`, title: b.label, text: b.description }));
  return (
    <>
      <PageHero
        eyebrow="Oportunidades"
        title={band.title}
        intro={band.description}
        crumbs={[
          { name: "Oportunidades", path: "/oportunidades" },
          { name: band.label, path: `/oportunidades/${band.slug}` },
        ]}
      />
      <SectionShell variant="light" labelledBy="band-list">
        <h2 id="band-list" className="sr-only">
          Listado de oportunidades
        </h2>
        {cards.length > 0 ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {cards.map((c, i) => (
              <Reveal key={c.id} delay={(i % 3) * 0.08}>
                <MarketingCard data={c} />
              </Reveal>
            ))}
          </div>
        ) : (
          <p className="text-[var(--ds-mute)]">
            Ahora mismo no hay oportunidades verificadas en esta colección. El radar se actualiza a diario.
          </p>
        )}
        <Disclaimer short className="mt-10" />
      </SectionShell>
      <RelatedLinks title="Otras colecciones" variant="dark" links={others.slice(0, 3)} />
      <FinalCta />
    </>
  );
}
