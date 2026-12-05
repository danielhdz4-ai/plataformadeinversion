import { SeoCaptureLanding } from "@/components/marketing/SeoCaptureLanding";
import { loadSeoLandingShowcase } from "@/lib/marketing/seo-landing-data";
import { MARKET_GUIDE_STORY } from "@/lib/marketing/seo-landing-visuals";
import { countShowcaseVerified } from "@/lib/marketing/showcase-verified.server";
import { seoLandingRobots } from "@/lib/seo/launch";
import { pageMetadata } from "@/lib/seo";

export const revalidate = 3600;

const PATH = "/como-saber-si-un-piso-esta-por-debajo-de-mercado";

export async function generateMetadata() {
  const verified = await countShowcaseVerified({});
  const robots = seoLandingRobots(verified);
  return pageMetadata({
    title: "Cómo saber si un piso está por debajo de mercado",
    description:
      "Valoración, descuento verificado y rango honesto: el método de Radar Inversión para comparar precio de anuncio con datos notariales y renta.",
    path: PATH,
    noindex: robots.noindex,
    follow: robots.follow,
  });
}

export default async function DebajoDeMercadoPage() {
  const data = await loadSeoLandingShowcase({});
  return (
    <SeoCaptureLanding
      path={PATH}
      eyebrow="Guía · valoración"
      heroTitle="Cómo saber si un piso está por debajo de mercado"
      heroIntro="No basta con un porcentaje en el título del anuncio. Contrastamos precio, valoración por comparable y estadística del código postal, y solo marcamos descuento verificado con confianza A o B."
      crumbs={[{ name: "Guía bajo mercado", path: PATH }]}
      listingsCount={data.listingsCount}
      heroCards={data.heroCards}
      marqueeCards={data.marqueeCards}
      carouselDiscount={data.carouselDiscount}
      carouselRoi={data.carouselRoi}
      featured={data.featured}
      imageStory={MARKET_GUIDE_STORY}
      body={
        <>
          <h2>Tres comprobaciones que hacemos en cada ficha</h2>
          <ol>
            <li>
              <strong>Valoración de referencia</strong> con operaciones notariales del CP y comparables de venta cuando
              hay muestra suficiente.
            </li>
            <li>
              <strong>Descuento conservador</strong> frente a esa valoración, no frente al precio de salida del banco.
            </li>
            <li>
              <strong>Renta defendible</strong> con comparables de alquiler o SERPAVI municipal, sin pegar la renta al
              techo artificial del 7,8 % bruto.
            </li>
          </ol>
          <h2>Señales de alerta</h2>
          <p>
            Precios redondos repetidos, metros sin fotos interiores, valoración con confianza C o descuentos &gt; 35 %
            sin muestra: en la plataforma no se publican como verificados ni en estas landings.
          </p>
        </>
      }
      faq={[
        {
          q: "¿Es lo mismo que un tasador?",
          a: "No sustituimos una tasación reglada. Ofrecemos una estimación trazable para priorizar qué anuncios merecen una visita.",
        },
        {
          q: "¿De dónde sale la valoración?",
          a: "Motor v2 con notariado, comparables y controles de publicación documentados en /metodologia y /fuentes-de-datos.",
        },
      ]}
    />
  );
}