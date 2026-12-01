import Link from "next/link";
import { SectionShell } from "@/components/ui/SectionShell";
import { FinalCta } from "@/components/marketing/FinalCta";
import { MarketingCard } from "@/components/marketing/OpportunityModal";
import { PageHero } from "@/components/marketing/PageHero";
import { Reveal } from "@/components/marketing/Reveal";
import { Disclaimer } from "@/components/marketing/Disclaimer";
import { BAND_CONFIG, getListingsCount, loadOpportunities } from "@/lib/marketing/snapshot";
import { pageMetadata } from "@/lib/seo";
import { formatInt } from "@/lib/ui/format";

export const revalidate = 3600;

export const metadata = pageMetadata({
  title: "Oportunidades inmobiliarias: pisos para invertir",
  description:
    "Escaparate nacional de pisos con descuento frente a su valoración, ROI neto y score explicado. Colecciones por precio y por descuento.",
  path: "/oportunidades",
});

export default async function OportunidadesPage() {
  const [cards, count] = await Promise.all([
    loadOpportunities({ priceMax: 350_000, limit: 12, perCity: 2 }),
    getListingsCount(),
  ]);
  return (
    <>
      <PageHero
        eyebrow="Oportunidades"
        title="Oportunidades inmobiliarias para invertir en toda España"
        intro={
          count
            ? `El radar vigila ${formatInt(count)} anuncios activos y deja arriba los que tienen descuento y rentabilidad.`
            : "Pisos con descuento frente a su valoración, ordenados por score."
        }
        crumbs={[{ name: "Oportunidades", path: "/oportunidades" }]}
      />
      <SectionShell variant="light" labelledBy="bands-title">
        <h2 id="bands-title" className="mb-8 font-heading text-title font-medium">
          Colecciones
        </h2>
        <ul className="grid gap-5 md:grid-cols-2 lg:grid-cols-4">
          {Object.values(BAND_CONFIG).map((b) => (
            <li key={b.slug}>
              <Link
                href={`/oportunidades/${b.slug}`}
                className="group block h-full rounded-tile border border-[var(--ds-line-strong)] bg-[var(--ds-surface)] p-5 transition-colors hover:border-[var(--ds-accent-line)]"
              >
                <span className="font-heading font-medium">{b.label}</span>
                <span className="mt-2 block text-sm text-[var(--ds-mute)]">{b.description}</span>
              </Link>
            </li>
          ))}
        </ul>
        {cards.length > 0 ? (
          <>
            <h2 className="mt-16 mb-8 font-heading text-title font-medium">Las mejores ahora mismo</h2>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {cards.map((c, i) => (
                <Reveal key={c.id} delay={(i % 3) * 0.08}>
                  <MarketingCard data={c} />
                </Reveal>
              ))}
            </div>
          </>
        ) : null}
        <Disclaimer short className="mt-10" />
      </SectionShell>
      <FinalCta />
    </>
  );
}
