import { FinalCta } from "@/components/marketing/FinalCta";
import { JsonLd } from "@/components/marketing/JsonLd";
import { PageHero } from "@/components/marketing/PageHero";
import { Prose } from "@/components/marketing/Prose";
import { PurchaseCalculators } from "@/components/marketing/PurchaseCalculators";
import { RelatedLinks } from "@/components/marketing/RelatedLinks";
import { ITP_BY_CCAA } from "@/lib/marketing/itp";
import { absoluteUrl, pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Calculadora de ITP por comunidad autónoma",
  description:
    "Calcula el ITP al comprar una vivienda de segunda mano según tu comunidad autónoma. Tipos orientativos y coste total con impuestos.",
  path: "/herramientas/calculadora-itp",
});

export default function Page() {
  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "WebApplication",
          name: "Calculadora de ITP",
          applicationCategory: "FinanceApplication",
          operatingSystem: "Web",
          url: absoluteUrl("/herramientas/calculadora-itp"),
          offers: { "@type": "Offer", price: "0", priceCurrency: "EUR" },
        }}
      />
      <PageHero
        eyebrow="Herramienta gratuita"
        title="Calculadora de ITP por comunidad autónoma"
        intro="Calcula el Impuesto de Transmisiones Patrimoniales de una vivienda de segunda mano."
        crumbs={[
          { name: "Herramientas", path: "/herramientas" },
          { name: "Calculadora de ITP", path: "/herramientas/calculadora-itp" },
        ]}
        updated="29 de noviembre de 2026"
      />
      <PurchaseCalculators mode="itp" />
      <Prose>
        <h2>Tipos generales de ITP por comunidad</h2>
        <table>
          <thead>
            <tr>
              <th scope="col">Comunidad</th>
              <th scope="col">Tipo general</th>
            </tr>
          </thead>
          <tbody>
            {ITP_BY_CCAA.map((r) => (
              <tr key={r.slug}>
                <td>{r.ccaa}</td>
                <td className="tnum">{r.pct.toString().replace(".", ",")} %</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p>
          Son tipos generales orientativos. Existen reducciones para determinados colectivos y tramos según el valor del
          inmueble. Consulta la normativa autonómica vigente o a un asesor antes de decidir.
        </p>
      </Prose>
      <RelatedLinks
        links={[
          { href: "/guias/fiscalidad/itp-por-comunidad-autonoma", title: "Guía: ITP por comunidad" },
          { href: "/herramientas/calculadora-gastos-compra", title: "Gastos de compra" },
          { href: "/herramientas/calculadora-rentabilidad-alquiler", title: "Rentabilidad de alquiler" },
        ]}
      />
      <FinalCta />
    </>
  );
}
