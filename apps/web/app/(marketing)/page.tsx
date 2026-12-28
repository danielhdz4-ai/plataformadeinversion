import { AboutSection } from "@/components/marketing/AboutSection";
import { FaqSection } from "@/components/marketing/FaqSection";
import { FeaturedOpportunity } from "@/components/marketing/FeaturedOpportunity";
import { FinalCta } from "@/components/marketing/FinalCta";
import { Hero } from "@/components/marketing/Hero";
import { HomeCatalogStatsSection } from "@/components/marketing/HomeCatalogStatsSection";
import { HowItWorks } from "@/components/marketing/HowItWorks";
import { JsonLd } from "@/components/marketing/JsonLd";
import { LiveCalculator } from "@/components/marketing/LiveCalculator";
import { OfficialData } from "@/components/marketing/OfficialData";
import { OpportunityMarquee } from "@/components/marketing/OpportunityMarquee";
import { PricingSection } from "@/components/marketing/PricingSection";
import { RelatedLinks } from "@/components/marketing/RelatedLinks";
import { ScoreExplained } from "@/components/marketing/ScoreExplained";
import { ServicesSection } from "@/components/marketing/ServicesSection";
import { VenderHomeSection } from "@/components/vender/VenderHomeSection";
import { Testimonials, type Testimonial } from "@/components/marketing/Testimonials";
import testimonials from "@/content/testimonials.json";
import { FAQS } from "@/lib/marketing/copy";
import { captureLandingPath } from "@/lib/marketing/capture-landings";
import { getHomePublicSnapshot } from "@/lib/marketing/home-public.server";
import { organizationLd, pageMetadata, softwareApplicationLd, websiteLd } from "@/lib/seo";

export const revalidate = 3600;

export const metadata = pageMetadata({
  title: "Radar Inversión: pisos para invertir con datos",
  description:
    "Encuentra pisos para invertir con score explicable, ROI neto estimado y descuento frente a valoración oficial. Escaparate nacional actualizado a diario.",
  path: "/",
  absoluteTitle: true,
});

export default async function HomePage() {
  const { cards, listingsCount, catalog } = await getHomePublicSnapshot();
  const featured = cards.find((c) => c.scoreParts && c.scoreParts.length > 1) ?? cards[0];
  const heroCards = cards.slice(0, 3);
  const marqueeCards = cards.slice(3).length >= 4 ? cards.slice(3) : cards;

  return (
    <>
      <JsonLd data={[organizationLd(), websiteLd(), softwareApplicationLd()]} />
      <Hero cards={heroCards} listingsCount={listingsCount} />
      <HomeCatalogStatsSection initial={catalog} />
      <OpportunityMarquee cards={marqueeCards} />
      <FeaturedOpportunity data={featured} />
      <HowItWorks />
      <RelatedLinks
        variant="dark"
        title="Cómo empezar con el radar"
        links={[
          {
            href: "/captacion/como-funciona-radar-inversion",
            title: "Cómo funciona la plataforma",
            text: "Inventario vivo, score, valoración y ROI neto en una guía larga.",
          },
          {
            href: "/captacion/escaner-inversion-inmobiliaria",
            title: "Escáner por mapa y CP",
            text: "Tu barrio ordenado por datos, no por scroll del portal.",
          },
          {
            href: "/captacion/encontrar-chollos-inmobiliarios",
            text: "Descuentos verificados, alertas y método sin ruido.",
            title: "Encontrar chollos",
          },
          {
            href: captureLandingPath("que-es-radar-inversion"),
            title: "Qué es Radar Inversión",
            text: "Plataforma para oportunidades en todo el inmobiliario español. Registro gratis.",
          },
          {
            href: captureLandingPath("mejores-inmuebles-para-invertir-espana"),
            title: "Mejores inmuebles en España",
            text: "Ranking por score y precio relativo. Planes Starter y Plus.",
          },
          {
            href: "/vender/barcelona",
            title: "Vender en Barcelona",
            text: "Captación para propietarios: inversores, gestor y visita al inmueble.",
          },
        ]}
      />
      <ScoreExplained example={featured} />
      <ServicesSection cards={cards} />
      <VenderHomeSection />
      <OfficialData />
      <AboutSection />
      <Testimonials items={testimonials as Testimonial[]} variant="dark" />
      <LiveCalculator />
      <PricingSection />
      <FaqSection items={FAQS} variant="dark" />
      <FinalCta />
    </>
  );
}
