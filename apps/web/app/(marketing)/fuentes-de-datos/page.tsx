import { FinalCta } from "@/components/marketing/FinalCta";
import { PageHero } from "@/components/marketing/PageHero";
import { Prose } from "@/components/marketing/Prose";
import { RelatedLinks } from "@/components/marketing/RelatedLinks";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Fuentes de datos: Catastro, Notariado e INE",
  description:
    "Qué aporta cada fuente oficial a Radar Inversión: Catastro, Notariado e INE, y cómo las combinamos con los anuncios de portales.",
  path: "/fuentes-de-datos",
});

export default function FuentesPage() {
  return (
    <>
      <PageHero
        eyebrow="Fuentes de datos"
        title="Fuentes de datos: Catastro, Notariado e INE"
        intro="Combinamos anuncios públicos con datos oficiales para medir cada precio frente a la realidad de su zona."
        crumbs={[{ name: "Fuentes de datos", path: "/fuentes-de-datos" }]}
        updated="29 de noviembre de 2026"
      />
      <Prose>
        <h2>Anuncios de portales públicos</h2>
        <p>
          Recopilamos anuncios activos de portales inmobiliarios y de entidades que publican su cartera de inmuebles.
          Mostramos una tarjeta ligera con la foto principal y siempre enlazamos al anuncio original. Los datos de cada
          anuncio (precio, superficie, habitaciones) los declara el vendedor y pueden contener errores.
        </p>
        <h2>Notariado</h2>
        <p>
          Los precios de compraventa escriturados son la mejor referencia de lo que realmente se paga en una zona, frente
          al precio de anuncio, que es una expectativa. Los usamos para construir la valoración de referencia y calcular
          el descuento de cada oportunidad.
        </p>
        <h2>Catastro</h2>
        <p>
          El Catastro aporta superficie, uso y año de construcción. Nos sirve para contrastar lo que declara el anuncio y
          para detectar potencial de reforma en edificios antiguos.
        </p>
        <h2>INE</h2>
        <p>
          El Instituto Nacional de Estadística ofrece indicadores demográficos y de renta por sección censal. Ayudan a
          entender la demanda de alquiler de cada zona y a comparar municipios con criterios homogéneos.
        </p>
        <h2>Actualización y atribución</h2>
        <p>
          Los anuncios se actualizan a diario y descartamos los que llevan demasiado tiempo sin verse activos. Los datos
          oficiales se actualizan con la periodicidad con la que cada organismo los publica. Radar Inversión no está
          afiliada ni avalada por el Catastro, el Notariado ni el INE; los citamos como fuentes de información pública.
        </p>
      </Prose>
      <RelatedLinks
        links={[
          { href: "/metodologia", title: "Metodología del score" },
          { href: "/servicios/valoracion-notarial", title: "Valoración notarial" },
          { href: "/como-funciona", title: "Cómo funciona" },
        ]}
      />
      <FinalCta />
    </>
  );
}
