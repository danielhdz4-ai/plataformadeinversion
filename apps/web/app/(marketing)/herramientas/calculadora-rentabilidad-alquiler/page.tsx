import { FinalCta } from "@/components/marketing/FinalCta";
import { JsonLd } from "@/components/marketing/JsonLd";
import { LandingImageStory } from "@/components/marketing/LandingImageStory";
import { LiveCalculator } from "@/components/marketing/LiveCalculator";
import { PageHero } from "@/components/marketing/PageHero";
import { ProductShot } from "@/components/marketing/ProductShot";
import { Prose } from "@/components/marketing/Prose";
import { RelatedLinks } from "@/components/marketing/RelatedLinks";
import { CalculatorLandingProse } from "@/lib/marketing/seo-landing-prose";
import { getListingsCount } from "@/lib/marketing/snapshot";
import {
  CALCULATOR_STORY,
  SEO_EXTENDED_PRODUCT_SHOTS,
} from "@/lib/marketing/seo-landing-visuals";
import { countShowcaseVerified } from "@/lib/marketing/showcase-verified.server";
import { seoLandingRobots } from "@/lib/seo/launch";
import { absoluteUrl, pageMetadata } from "@/lib/seo";

export const revalidate = 3600;

export async function generateMetadata() {
  const verified = await countShowcaseVerified({});
  const robots = seoLandingRobots(verified);
  return pageMetadata({
    title: "Calculadora rentabilidad alquiler neta",
    description:
      "Calcula la rentabilidad neta de un piso para alquilar con y sin hipoteca: ITP, gastos de cierre, cuota y cash flow. Misma lógica que la app.",
    path: "/herramientas/calculadora-rentabilidad-alquiler",
    noindex: robots.noindex,
    follow: robots.follow,
  });
}

export default async function Page() {
  const listingsCount = await getListingsCount();
  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "WebApplication",
          name: "Calculadora de rentabilidad de alquiler",
          applicationCategory: "FinanceApplication",
          operatingSystem: "Web",
          url: absoluteUrl("/herramientas/calculadora-rentabilidad-alquiler"),
          offers: { "@type": "Offer", price: "0", priceCurrency: "EUR" },
        }}
      />
      <PageHero
        eyebrow="Herramienta gratuita"
        title="Calculadora de rentabilidad de alquiler"
        intro="Introduce precio, renta e hipoteca y compara tu ROI sobre capital con y sin apalancamiento."
        crumbs={[
          { name: "Herramientas", path: "/herramientas" },
          { name: "Rentabilidad de alquiler", path: "/herramientas/calculadora-rentabilidad-alquiler" },
        ]}
        updated="5 de diciembre de 2026"
      />
      {listingsCount != null ? (
        <p className="mx-auto -mt-8 mb-4 max-w-[1280px] px-5 text-center text-sm text-ink-muted sm:px-8">
          {listingsCount.toLocaleString("es-ES")} anuncios con análisis en el radar nacional
        </p>
      ) : null}
      <LiveCalculator heading={false} />
      <Prose>
        <CalculatorLandingProse />
      </Prose>
      <LandingImageStory blocks={CALCULATOR_STORY} />
      {SEO_EXTENDED_PRODUCT_SHOTS.map((shot) => (
        <ProductShot key={shot.src} src={shot.src} alt={shot.alt} caption={shot.caption} />
      ))}
      <RelatedLinks
        links={[
          { href: "/guias/rentabilidad/rentabilidad-bruta-vs-neta", title: "Rentabilidad bruta vs neta" },
          { href: "/herramientas/calculadora-itp", title: "Calculadora de ITP" },
          { href: "/metodologia", title: "Metodología" },
        ]}
      />
      <FinalCta />
    </>
  );
}