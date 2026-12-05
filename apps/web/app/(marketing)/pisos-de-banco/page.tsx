import { SeoCaptureLanding } from "@/components/marketing/SeoCaptureLanding";
import { BANK_PROVINCE_LANDINGS } from "@/lib/marketing/pisos-banco-seo";
import { loadSeoLandingShowcase } from "@/lib/marketing/seo-landing-data";
import { BankLandingProse } from "@/lib/marketing/seo-landing-prose";
import { BANK_LANDING_STORY } from "@/lib/marketing/seo-landing-visuals";
import { countShowcaseVerified } from "@/lib/marketing/showcase-verified.server";
import { seoLandingRobots } from "@/lib/seo/launch";
import { pageMetadata } from "@/lib/seo";

export const revalidate = 3600;

const PATH = "/pisos-de-banco";

export async function generateMetadata() {
  const verified = await countShowcaseVerified({ bankOnly: true });
  const robots = seoLandingRobots(verified);
  return pageMetadata({
    title: "Pisos de banco para invertir en España",
    description:
      "Inventario de activos de servicers (Hipoges, Solvia, Altamira, Servihabitat) con descuento verificado y score explicable. Datos del radar, no promesas.",
    path: PATH,
    noindex: robots.noindex,
    follow: robots.follow,
  });
}

export default async function PisosDeBancoHubPage() {
  const data = await loadSeoLandingShowcase({ bankOnly: true });
  return (
    <SeoCaptureLanding
      path={PATH}
      eyebrow="Pisos de banco · servicers"
      heroTitle="Pisos de banco para invertir con datos verificados"
      heroIntro="Rastreamos Hipoges, Solvia, Altamira y Servihabitat. Cada tarjeta muestra descuento frente a valoración solo si pasa nuestro control de confianza (≥ B), con foto única y enlace al anuncio original."
      crumbs={[{ name: "Pisos de banco", path: PATH }]}
      listingsCount={data.listingsCount}
      heroCards={data.heroCards}
      marqueeCards={data.marqueeCards}
      carouselDiscount={data.carouselDiscount}
      carouselRoi={data.carouselRoi}
      featured={data.featured}
      imageStory={BANK_LANDING_STORY}
      body={
        <>
          <BankLandingProse />
          <h2>Provincias con inventario</h2>
          <ul>
            {BANK_PROVINCE_LANDINGS.map((p) => (
              <li key={p.slug}>
                <a href={`/pisos-de-banco/${p.slug}`}>Pisos de banco en {p.name}</a>
              </li>
            ))}
          </ul>
        </>
      }
      faq={[
        {
          q: "¿De dónde salen los datos?",
          a: "Del mismo radar que alimenta la app: scraping ético con enlace al portal, valoración y descuento calculados con motor v2 y controles de confianza.",
        },
        {
          q: "¿Qué significa descuento verificado?",
          a: "Que el descuento frente a valoración cumple umbrales de muestra notarial y confianza A o B. Si no, no aparece en esta landing.",
        },
      ]}
    />
  );
}