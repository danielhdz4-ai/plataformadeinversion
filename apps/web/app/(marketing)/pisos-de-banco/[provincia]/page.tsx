import { notFound } from "next/navigation";
import { SeoCaptureLanding } from "@/components/marketing/SeoCaptureLanding";
import { bankProvinceBySlug } from "@/lib/marketing/pisos-banco-seo";
import { loadSeoLandingShowcase } from "@/lib/marketing/seo-landing-data";
import { BANK_LANDING_STORY } from "@/lib/marketing/seo-landing-visuals";
import { countShowcaseVerified } from "@/lib/marketing/showcase-verified.server";
import { seoLandingRobots } from "@/lib/seo/launch";
import { pageMetadata } from "@/lib/seo";

export const revalidate = 3600;

type Params = { provincia: string };

export async function generateStaticParams() {
  return [{ provincia: "valencia" }, { provincia: "madrid" }, { provincia: "barcelona" }];
}

export async function generateMetadata({ params }: { params: Promise<Params> }) {
  const { provincia } = await params;
  const prov = bankProvinceBySlug(provincia);
  if (!prov) return {};
  const verified = await countShowcaseVerified({
    bankOnly: true,
    ccaa: prov.ccaa,
    postalPrefix: prov.postalPrefix,
  });
  const robots = seoLandingRobots(verified);
  const path = `/pisos-de-banco/${provincia}`;
  return pageMetadata({
    title: `Pisos de banco en ${prov.name} para invertir`,
    description: `Activos de servicers en ${prov.name} con descuento verificado, ROI neto y score. Inventario vivo del radar.`,
    path,
    noindex: robots.noindex,
    follow: robots.follow,
  });
}

export default async function PisosDeBancoProvinciaPage({ params }: { params: Promise<Params> }) {
  const { provincia } = await params;
  const prov = bankProvinceBySlug(provincia);
  if (!prov) notFound();
  const path = `/pisos-de-banco/${provincia}`;
  const data = await loadSeoLandingShowcase({
    bankOnly: true,
    ccaa: prov.ccaa,
    postalPrefix: prov.postalPrefix,
  });

  return (
    <SeoCaptureLanding
      path={path}
      eyebrow={`Pisos de banco · ${prov.name}`}
      heroTitle={`Pisos de banco en ${prov.name}: oportunidades con dato propio`}
      heroIntro={`Filtramos activos de Hipoges, Solvia, Altamira y Servihabitat en ${prov.name}. Tarjetas con descuento verificado (confianza ≥ B), sin fotos duplicadas ni placeholders.`}
      crumbs={[
        { name: "Pisos de banco", path: "/pisos-de-banco" },
        { name: prov.name, path },
      ]}
      listingsCount={data.listingsCount}
      heroCards={data.heroCards}
      marqueeCards={data.marqueeCards}
      carouselDiscount={data.carouselDiscount}
      carouselRoi={data.carouselRoi}
      carouselLocal={data.carouselLocal}
      carouselLocalTitle={`Oportunidades en ${prov.name}`}
      featured={data.featured}
      imageStory={BANK_LANDING_STORY}
      body={
        <>
          <h2>Inventario en {prov.name}</h2>
          <p>
            Los carruseles mezclan activos de servicers en {prov.name} con una selección nacional del radar cuando hace
            falta completar la muestra. Priorizamos siempre descuento verificado (confianza ≥ B) y fotos únicas — la
            misma regla que en la home.
          </p>
          <p>
            Cada tarjeta enlaza a la ficha con valoración, renta estimada y desglose del score. Los precios y rentas
            provienen del anuncio y de comparables; la valoración usa estadística notarial cuando la muestra es
            suficiente.
          </p>
          <h2>Servicers que rastreamos</h2>
          <p>
            Hipoges, Solvia, Altamira y Servihabitat publican en portales habituales. No hace falta buscar en cuatro
            sitios: filtramos por CP {prov.postalPrefix}× y comunidad {prov.ccaa}, y marcamos el portal de origen en cada
            ficha.
          </p>
          <h2>Cómo interpretar el score</h2>
          <p>
            El score resume descuento, rentabilidad, frescura y calidad de datos. No es una recomendación de compra: revisa
            el rango de valoración, la renta y el estado del inmueble antes de una visita. Detalle en{" "}
            <a href="/metodologia">metodología</a>.
          </p>
          <h2>Próximo paso</h2>
          <p>
            Regístrate gratis, guarda favoritos en {prov.citySample} o alrededores y lanza un escáner si quieres ampliar
            el radio más allá de los carruseles estáticos de esta página.
          </p>
        </>
      }
      faq={[
        {
          q: `¿Cuántos pisos de banco hay en ${prov.name}?`,
          a: `El inventario cambia a diario. En esta página ves una muestra actualizada cada hora; el contador global del radar suma todos los anuncios analizados en España.`,
        },
        {
          q: "¿Puedo ver el anuncio original?",
          a: "Sí: cada tarjeta enlaza al portal de origen. Las imágenes se sirven vía proxy respetando el enlace fuente.",
        },
      ]}
    />
  );
}