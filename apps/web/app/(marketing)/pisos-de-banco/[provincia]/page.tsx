import { notFound } from "next/navigation";
import { SeoCaptureLanding } from "@/components/marketing/SeoCaptureLanding";
import { bankProvinceBySlug } from "@/lib/marketing/pisos-banco-seo";
import { loadSeoLandingShowcase } from "@/lib/marketing/seo-landing-data";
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
      carouselDiscount={data.carouselDiscount}
      carouselRoi={data.carouselRoi}
      featured={data.featured}
      body={
        <>
          <h2>Inventario en {prov.name}</h2>
          <p>
            Mostramos hasta doce inmuebles por carrusel, priorizando descuento verificado y ROI neto estimado. Los precios
            y rentas provienen del anuncio y de comparables; la valoración usa estadística notarial cuando la muestra es
            suficiente.
          </p>
          <h2>Cómo interpretar el score</h2>
          <p>
            El score resume descuento, rentabilidad, frescura y calidad de datos. No es una recomendación de compra: revisa
            la ficha, el rango de valoración y la renta antes de decidir. Detalle en{" "}
            <a href="/metodologia">metodología</a>.
          </p>
        </>
      }
      faq={[
        {
          q: `¿Cuántos pisos de banco hay en ${prov.name}?`,
          a: "El número exacto varía cada día. Solo publicamos tarjetas verificadas; si el inventario es bajo, la página puede permanecer en noindex hasta alcanzar el umbral de 15 inmuebles.",
        },
        {
          q: "¿Puedo ver el anuncio original?",
          a: "Sí: cada tarjeta enlaza al portal de origen. Las imágenes se sirven vía proxy respetando el enlace fuente.",
        },
      ]}
    />
  );
}