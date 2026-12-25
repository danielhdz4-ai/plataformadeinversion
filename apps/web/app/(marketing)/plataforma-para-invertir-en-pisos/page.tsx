import { SeoCaptureLanding } from "@/components/marketing/SeoCaptureLanding";
import { loadSeoLandingShowcase } from "@/lib/marketing/seo-landing-data";
import { PlatformLandingProse } from "@/lib/marketing/seo-landing-prose";
import { PLATFORM_STORY } from "@/lib/marketing/seo-landing-visuals";
import { countShowcaseVerified } from "@/lib/marketing/showcase-verified.server";
import { seoLandingRobots } from "@/lib/seo/launch";
import { pageMetadata } from "@/lib/seo";

export const revalidate = 3600;

const PATH = "/plataforma-para-invertir-en-pisos";

export async function generateMetadata() {
  const verified = await countShowcaseVerified({});
  const robots = seoLandingRobots(verified);
  return pageMetadata({
    title: "Plataforma para invertir en pisos con score explicable",
    description:
      "Radar Inversión: escaparate nacional, escáner por zona, descuento verificado y planes desde 0 €. Empieza gratis sin tarjeta.",
    path: PATH,
    noindex: robots.noindex,
    follow: robots.follow,
  });
}

export default async function PlataformaInvertirPage() {
  const data = await loadSeoLandingShowcase({});
  return (
    <SeoCaptureLanding
      path={PATH}
      eyebrow="Producto"
      heroTitle="La plataforma para encontrar pisos para invertir, no solo anuncios"
      heroIntro="Unifica inventario, valoración, renta y score en un solo radar. Plan Gratis con vista previa real; Starter y Plus desbloquean escáner, alertas y fichas completas."
      crumbs={[{ name: "Plataforma", path: PATH }]}
      listingsCount={data.listingsCount}
      verifiedShowcaseCount={data.verifiedCount > 0 ? data.verifiedCount : null}
      hasStrictVerified={data.hasStrictVerified}
      heroCards={data.heroCards}
      marqueeCards={data.marqueeCards}
      carouselDiscount={data.carouselDiscount}
      carouselRoi={data.carouselRoi}
      featured={data.featured}
      imageStory={PLATFORM_STORY}
      body={<PlatformLandingProse />}
      faq={[
        {
          q: "¿En qué se diferencia de un portal?",
          a: "No somos un clasificado: priorizamos score, descuento verificado y ROI con reglas publicadas, no el anuncio que más paga.",
        },
        {
          q: "¿Necesito tarjeta para probar?",
          a: "No. El registro es en un paso (email o Google) y puedes ver oportunidades verificadas en menos de dos minutos.",
        },
      ]}
    />
  );
}