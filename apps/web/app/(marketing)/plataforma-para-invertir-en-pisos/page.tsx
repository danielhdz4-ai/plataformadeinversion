import { SeoCaptureLanding } from "@/components/marketing/SeoCaptureLanding";
import { loadSeoLandingShowcase } from "@/lib/marketing/seo-landing-data";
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
      heroCards={data.heroCards}
      marqueeCards={data.marqueeCards}
      carouselDiscount={data.carouselDiscount}
      carouselRoi={data.carouselRoi}
      featured={data.featured}
      imageStory={PLATFORM_STORY}
      body={
        <>
          <h2>Problema</h2>
          <p>
            Portales mezclan todo tipo de activos y destacan anuncios patrocinados. Idealista y otros ofrecen filtros de
            rentabilidad, pero el inversor necesita saber <em>por qué</em> un piso puntúa alto y si el descuento es
            defendible.
          </p>
          <h2>Método</h2>
          <p>
            Escaneamos territorio, calculamos valoración y renta con fuentes oficiales donde es posible, y publicamos score
            con desglose. Sin «garantías» ni rentabilidades sin rango.
          </p>
          <h2>Planes</h2>
          <p>
            Gratis: vista previa del escaparate, calculadora y un escáner al mes. Plus: escáner ilimitado, alertas y ficha
            completa. Detalle en <a href="/precios">precios</a>.
          </p>
        </>
      }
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