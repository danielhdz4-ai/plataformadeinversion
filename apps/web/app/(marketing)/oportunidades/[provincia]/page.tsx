import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SectionShell } from "@/components/ui/SectionShell";
import { Disclaimer } from "@/components/marketing/Disclaimer";
import { FinalCta } from "@/components/marketing/FinalCta";
import { MarketingCard } from "@/components/marketing/OpportunityModal";
import { PageHero } from "@/components/marketing/PageHero";
import { ProgrammaticProvinceHub } from "@/components/marketing/ProgrammaticProvinceHub";
import { RelatedLinks } from "@/components/marketing/RelatedLinks";
import { Reveal } from "@/components/marketing/Reveal";
import { BAND_CONFIG, loadOpportunities } from "@/lib/marketing/snapshot";
import {
  getProgrammaticPageByPath,
  pagesForKind,
  provinceHubStats,
  registeredProgrammaticPathSet,
} from "@/lib/seo/programmatic/registry";
import { provinceBySlug } from "@/lib/seo/programmatic/provinces";
import { programmaticMetadata } from "@/lib/seo/programmatic/metadata";
import { pageMetadata } from "@/lib/seo";

export const revalidate = 86_400;

type Params = { provincia: string };

export async function generateStaticParams(): Promise<Params[]> {
  const bands = Object.keys(BAND_CONFIG).map((provincia) => ({ provincia }));
  const hubs = (await pagesForKind("oportunidades-provincia")).map((p) => ({
    provincia: p.provincia,
  }));
  const seen = new Set<string>();
  return [...bands, ...hubs].filter((p) => {
    if (seen.has(p.provincia)) return false;
    seen.add(p.provincia);
    return true;
  });
}

export async function generateMetadata({
  params,
}: {
  params: Promise<Params>;
}): Promise<Metadata> {
  const { provincia } = await params;
  const band = BAND_CONFIG[provincia];
  if (band) {
    return pageMetadata({
      title: band.title,
      description: band.description,
      path: `/oportunidades/${band.slug}`,
    });
  }
  const prov = provinceBySlug(provincia);
  const page = await getProgrammaticPageByPath(`/oportunidades/${provincia}`);
  if (!prov || !page) return {};
  return programmaticMetadata({
    title: `Oportunidades inmobiliarias en ${prov.name}`,
    description: `Municipios con oportunidades verificadas, descuento medio y ROI neto en ${prov.name}. Datos del radar en tiempo casi real.`,
    path: page.path,
    indexable: page.indexable,
    canonicalPath: page.canonicalPath,
  });
}

export default async function OportunidadesProvinciaPage({ params }: { params: Promise<Params> }) {
  const { provincia } = await params;
  const band = BAND_CONFIG[provincia];
  if (band) {
    const cards = await loadOpportunities({
      priceMax: band.priceMax,
      limit: 18,
      perCity: 3,
      orderBy: band.orderBy,
    });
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

  const prov = provinceBySlug(provincia);
  if (!prov) notFound();
  const hub = await provinceHubStats(provincia);
  if (!hub) notFound();
  const page = await getProgrammaticPageByPath(`/oportunidades/${provincia}`);
  const paths = await registeredProgrammaticPathSet();
  const bankLinks = hub.municipalities
    .slice(0, 3)
    .map((m) => ({
      href: `/pisos-de-banco/${provincia}/${m.slug}`,
      title: `Banco · ${m.name}`,
    }))
    .filter((l) => paths.has(l.href));
  return (
    <ProgrammaticProvinceHub
      provinceName={hub.prov.name}
      provinciaSlug={provincia}
      municipalities={hub.municipalities}
      indexable={page?.indexable ?? false}
      bankRelatedLinks={bankLinks}
    />
  );
}