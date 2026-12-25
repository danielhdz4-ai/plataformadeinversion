import { Disclaimer } from "@/components/marketing/Disclaimer";
import { FaqSection } from "@/components/marketing/FaqSection";
import { FinalCta } from "@/components/marketing/FinalCta";
import { JsonLd } from "@/components/marketing/JsonLd";
import { PageHero } from "@/components/marketing/PageHero";
import { Prose } from "@/components/marketing/Prose";
import { RelatedLinks } from "@/components/marketing/RelatedLinks";
import { OpportunityCard, type OpportunityCardData } from "@/components/ui/OpportunityCard";
import { collectionPageLd } from "@/lib/seo/programmatic/collection-ld";
import type { MunicipioStats } from "@/lib/seo/programmatic/page-data";
import { breadcrumbLd, faqLd } from "@/lib/seo";
import Link from "next/link";

export type ProgrammaticLandingProps = {
  path: string;
  title: string;
  description: string;
  eyebrow: string;
  heroTitle: string;
  heroIntro: string;
  crumbs: { name: string; path: string }[];
  stats: MunicipioStats;
  openCards: OpportunityCardData[];
  lockedCount: number;
  bodyParagraphs: string[];
  faq: { q: string; a: string }[];
  related: { href: string; title: string; text?: string }[];
  indexable: boolean;
  canonicalPath?: string;
};

export function ProgrammaticMunicipioLanding(props: ProgrammaticLandingProps) {
  const statsBits: string[] = [];
  if (props.stats.verifiedCount > 0) {
    statsBits.push(
      `${props.stats.verifiedCount.toLocaleString("es-ES")} oportunidades verificadas en esta vista`
    );
  }
  if (props.stats.avgDiscountPct != null) {
    statsBits.push(`descuento medio ${props.stats.avgDiscountPct.toLocaleString("es-ES")} %`);
  }
  if (props.stats.avgRoiNet != null) {
    statsBits.push(`ROI neto medio ${props.stats.avgRoiNet.toLocaleString("es-ES")} %`);
  }
  if (props.stats.avgSqmPrice != null) {
    statsBits.push(
      `${Math.round(props.stats.avgSqmPrice).toLocaleString("es-ES")} €/m² de media`
    );
  }
  if (props.stats.bankSharePct != null && props.stats.portalSharePct != null) {
    statsBits.push(
      `mezcla ${props.stats.bankSharePct} % banca/servicers · ${props.stats.portalSharePct} % portales`
    );
  }

  return (
    <>
      <JsonLd
        data={[
          breadcrumbLd(props.crumbs),
          collectionPageLd({
            name: props.heroTitle,
            path: props.path,
            description: props.description,
            items: props.openCards,
          }),
        ]}
      />
      {props.faq.length > 0 ? <JsonLd data={faqLd(props.faq, props.path)} /> : null}
      <PageHero
        eyebrow={props.eyebrow}
        title={props.heroTitle}
        intro={props.heroIntro}
        crumbs={props.crumbs}
      />
      <section className="ds ds-light border-t border-line py-14">
        <div className="mx-auto max-w-[1280px] px-5 sm:px-8">
          {statsBits.length > 0 ? (
            <ul className="mb-10 flex flex-wrap gap-3 text-sm text-ink-muted">
              {statsBits.map((line) => (
                <li
                  key={line}
                  className="rounded-full border border-line bg-surface px-4 py-2 tabular-nums"
                >
                  {line}
                </li>
              ))}
            </ul>
          ) : null}
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {props.openCards.map((c) => (
              <OpportunityCard key={c.id} data={c} />
            ))}
            {props.lockedCount > 0 ? (
              <div className="relative flex min-h-[280px] flex-col items-center justify-center overflow-hidden rounded-2xl border border-line bg-surface p-6 text-center sm:col-span-2 lg:col-span-1">
                <p className="text-4xl font-light tabular-nums text-ink/20">+{props.lockedCount}</p>
                <p className="mt-2 text-sm font-medium text-ink">Solo suscriptores</p>
                <p className="mt-1 max-w-xs text-xs text-ink-muted">
                  Accede al listado completo, enlaces a portales y escáner en la zona.
                </p>
                <Link
                  href="/precios"
                  className="mt-4 text-sm font-medium text-lime-800 underline underline-offset-2"
                >
                  Ver planes
                </Link>
              </div>
            ) : null}
          </div>
        </div>
      </section>
      <section className="ds border-t border-line bg-surface py-14">
        <div className="mx-auto max-w-[720px] px-5 sm:px-8">
          <Prose>
            {props.bodyParagraphs.map((p) => (
              <p key={p.slice(0, 48)}>{p}</p>
            ))}
          </Prose>
        </div>
      </section>
      {props.faq.length > 0 ? <FaqSection items={props.faq} /> : null}
      {props.related.length > 0 ? (
        <RelatedLinks title="Explora la zona" links={props.related} variant="dark" />
      ) : null}
      <Disclaimer short className="mx-auto max-w-[720px] px-5 py-8" />
      <FinalCta />
    </>
  );
}