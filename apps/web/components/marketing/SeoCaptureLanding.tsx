import { AboutSection } from "@/components/marketing/AboutSection";
import { CaptureDifferentiator } from "@/components/marketing/CaptureDifferentiator";
import { Disclaimer } from "@/components/marketing/Disclaimer";
import { FaqSection } from "@/components/marketing/FaqSection";
import { FeaturedOpportunity } from "@/components/marketing/FeaturedOpportunity";
import { FinalCta } from "@/components/marketing/FinalCta";
import { HeroFloatingCards } from "@/components/marketing/HeroFloatingCards";
import { HowItWorks } from "@/components/marketing/HowItWorks";
import { JsonLd } from "@/components/marketing/JsonLd";
import { LandingConversionStrip } from "@/components/marketing/LandingConversionStrip";
import { LandingCtaLink } from "@/components/marketing/LandingCtaLink";
import { LandingImageStory } from "@/components/marketing/LandingImageStory";
import { OpportunityCarousel } from "@/components/marketing/OpportunityCarousel";
import { OpportunityMarquee } from "@/components/marketing/OpportunityMarquee";
import { OfficialData } from "@/components/marketing/OfficialData";
import { PricingSection } from "@/components/marketing/PricingSection";
import { ProductShot } from "@/components/marketing/ProductShot";
import { Prose } from "@/components/marketing/Prose";
import { ScoreExplained } from "@/components/marketing/ScoreExplained";
import { ServicesSection } from "@/components/marketing/ServicesSection";
import type { ImageId } from "@/lib/images";
import { SEO_EXTENDED_PRODUCT_SHOTS } from "@/lib/marketing/seo-landing-visuals";
import { Button } from "@/components/ui/Button";
import type { OpportunityCardData } from "@/components/ui/OpportunityCard";
import { absoluteUrl, breadcrumbLd, faqLd, softwareApplicationLd } from "@/lib/seo";
import type { ReactNode } from "react";

export type SeoLandingProps = {
  path: string;
  heroTitle: string;
  heroIntro: string;
  eyebrow?: string;
  crumbs: { name: string; path: string }[];
  listingsCount: number | null;
  /** Misma cifra que Oportunidades activas en la app (`feed_showcase`). */
  verifiedShowcaseCount?: number | null;
  statsAsOf?: string | null;
  heroCards: OpportunityCardData[];
  carouselDiscount: OpportunityCardData[];
  carouselRoi: OpportunityCardData[];
  carouselLocal?: OpportunityCardData[];
  carouselLocalTitle?: string;
  marqueeCards?: OpportunityCardData[];
  featured?: OpportunityCardData;
  body: ReactNode;
  discountCarouselTitle?: string;
  roiCarouselTitle?: string;
  differentiator?: {
    headline: string;
    pillars: { title: string; text: string }[];
  };
  imageStory?: { title: string; paragraphs: string[]; imageId: ImageId }[];
  faq: { q: string; a: string }[];
  productShots?: { src: string; alt: string; caption: string }[];
  /** Si false: sin tarjetas vivas (no mostrar «0 anuncios» ni carruseles vacíos). */
  hasStrictVerified?: boolean;
};

export function SeoCaptureLanding(props: SeoLandingProps) {
  const showLiveCards =
    props.hasStrictVerified !== false &&
    props.heroCards.length > 0 &&
    (props.verifiedShowcaseCount ?? 0) > 0;
  const featured = showLiveCards ? (props.featured ?? props.heroCards[0]) : undefined;
  const statsLine =
    showLiveCards && props.listingsCount != null && props.listingsCount > 0
      ? props.listingsCount
      : null;
  return (
    <>
      <JsonLd
        data={[
          breadcrumbLd(props.crumbs),
          softwareApplicationLd(),
          {
            "@context": "https://schema.org",
            "@type": "WebPage",
            name: props.heroTitle,
            url: absoluteUrl(props.path),
          },
        ]}
      />
      {props.faq.length > 0 ? <JsonLd data={faqLd(props.faq, props.path)} /> : null}
      <section className="ds ds-dark relative overflow-hidden pb-16 pt-28 sm:pt-36">
        <div className="mx-auto grid max-w-[1280px] items-center gap-12 px-5 sm:px-8 lg:grid-cols-2">
          <div>
            {props.eyebrow ? (
              <p className="mb-4 text-xs tracking-[0.14em] text-white/60 uppercase">{props.eyebrow}</p>
            ) : null}
            <h1 className="font-heading text-display font-light text-white [text-wrap:balance]">{props.heroTitle}</h1>
            <p className="mt-6 text-base leading-relaxed text-white/75 sm:text-lg">{props.heroIntro}</p>
            {statsLine != null ? (
              <p className="mt-4 text-sm text-lime-300/90">
                {statsLine.toLocaleString("es-ES")} anuncios con análisis de motor
                {props.verifiedShowcaseCount != null && props.verifiedShowcaseCount > 0
                  ? ` · ${props.verifiedShowcaseCount.toLocaleString("es-ES")} en vitrina verificada hoy`
                  : ""}
                {props.statsAsOf ? ` · datos al ${props.statsAsOf}` : ""}
              </p>
            ) : showLiveCards ? null : (
              <p className="mt-4 text-sm text-white/60">
                Vitrina verificada en actualización; el contenido editorial y la metodología siguen siendo válidos.
              </p>
            )}
            <div className="mt-8 flex flex-wrap gap-3">
              <LandingCtaLink href="/registro" label="Empieza gratis" event="landing_cta_click" placement="hero" />
              <Button href="/metodologia" size="lg" variant="secondary">
                Metodología
              </Button>
            </div>
            <Disclaimer className="mt-6" />
          </div>
          <HeroFloatingCards
            cards={showLiveCards ? props.heroCards : []}
            listingsCount={statsLine}
          />
        </div>
      </section>
      {showLiveCards && (props.marqueeCards ?? [...props.carouselDiscount, ...props.carouselRoi]).length > 0 ? (
        <OpportunityMarquee cards={props.marqueeCards ?? [...props.carouselDiscount, ...props.carouselRoi]} />
      ) : null}
      {props.differentiator ? (
        <CaptureDifferentiator headline={props.differentiator.headline} pillars={props.differentiator.pillars} />
      ) : null}
      <LandingConversionStrip variant="compact" />
      {showLiveCards && props.carouselDiscount.length > 0 ? (
        <OpportunityCarousel
          title={props.discountCarouselTitle ?? "Más descuento frente a valoración"}
          cards={props.carouselDiscount}
        />
      ) : null}
      {showLiveCards && props.carouselRoi.length > 0 ? (
        <OpportunityCarousel
          title={props.roiCarouselTitle ?? "Mejor ROI bruto (vitrina verificada)"}
          cards={props.carouselRoi}
        />
      ) : null}
      {showLiveCards && props.carouselLocal && props.carouselLocal.length >= 4 ? (
        <OpportunityCarousel
          title={props.carouselLocalTitle ?? "En tu zona de búsqueda"}
          cards={props.carouselLocal}
        />
      ) : null}
      {featured ? <FeaturedOpportunity data={featured} /> : null}
      {!showLiveCards ? (
        <div className="py-8">
          {(props.productShots ?? SEO_EXTENDED_PRODUCT_SHOTS).slice(0, 2).map((shot) => (
            <div key={shot.src} className="py-6">
              <ProductShot src={shot.src} alt={shot.alt} caption={shot.caption} />
            </div>
          ))}
        </div>
      ) : null}
      <Prose variant="dark">{props.body}</Prose>
      {props.imageStory?.length ? <LandingImageStory blocks={props.imageStory} /> : null}
      {(props.productShots ?? SEO_EXTENDED_PRODUCT_SHOTS).map((shot) => (
        <div key={shot.src} className="py-10">
          <ProductShot src={shot.src} alt={shot.alt} caption={shot.caption} />
        </div>
      ))}
      <ServicesSection
        cards={
          showLiveCards && props.carouselRoi.length ? props.carouselRoi : props.carouselDiscount
        }
      />
      <HowItWorks />
      <OfficialData />
      {featured ? <ScoreExplained example={featured} /> : null}
      <LandingConversionStrip />
      <PricingSection />
      <FaqSection items={props.faq} variant="dark" />
      <AboutSection />
      <FinalCta />
    </>
  );
}