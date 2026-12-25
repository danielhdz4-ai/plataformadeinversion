import { FinalCta } from "@/components/marketing/FinalCta";
import { PageHero } from "@/components/marketing/PageHero";
import { Prose } from "@/components/marketing/Prose";
import { RelatedLinks } from "@/components/marketing/RelatedLinks";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Metodología: cómo se calcula el score y el ROI",
  description:
    "Cómo calculamos el score de 0 a 100, el descuento frente a valoración y el ROI neto de cada oportunidad inmobiliaria. Fórmulas y fuentes.",
  path: "/metodologia",
});

export default function MetodologiaPage() {
  return (
    <>
      <PageHero
        eyebrow="Metodología"
        title="Metodología: cómo se calcula el score de cada oportunidad"
        intro="Publicamos cómo funciona el score para que puedas auditarlo. Si un número no se puede explicar, no debería guiar una decisión de inversión."
        crumbs={[{ name: "Metodología", path: "/metodologia" }]}
        updated="25 de diciembre de 2026"
      />
      <Prose>
        <h2>Inventario vivo y guardados</h2>
        <p>
          La vitrina nacional solo incluye anuncios con señal del scraper en las últimas tres semanas y descuento o
          rentabilidad verificables. Los inmuebles que un usuario guarda no se archivan automáticamente por antigüedad:
          siguen en base de datos y, si cumplen calidad, pueden permanecer en vitrina aunque salgan del ranking general.
          Si un guardado deja de estar activo, la app lo muestra como «Ya no disponible» sin borrar tu lista.
        </p>
        <h2>Variedad de portales</h2>
        <p>
          El ranking aplica un cupo por portal (p. ej. Kelify, Fotocasa, pisos.com) para que el escaparate no quede
          dominado por una sola fuente, sin relajar el gate de verificación A/B ni el ROI sin comparables defendibles.
        </p>
        <h2>El score de 0 a 100</h2>
        <p>
          El score resume en un número cuánto merece la pena analizar un anuncio. Es la suma de varios factores, cada uno
          con un máximo, acotada entre 0 y 100. La ficha de cada oportunidad muestra los puntos de cada factor.
        </p>
        <table>
          <thead>
            <tr>
              <th scope="col">Factor</th>
              <th scope="col">Cómo puntúa</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Descuento vs valoración</td>
              <td>1,1 puntos por cada punto de descuento, entre −15 % y 35 %.</td>
            </tr>
            <tr>
              <td>ROI bruto</td>
              <td>2,2 puntos por cada punto de rentabilidad bruta, hasta el 18 %.</td>
            </tr>
            <tr>
              <td>Precio vs código postal</td>
              <td>0,8 puntos por cada punto por debajo del precio medio de su código postal, hasta el 25 %.</td>
            </tr>
            <tr>
              <td>Frescura del anuncio</td>
              <td>Suma si es reciente (hasta 7 días) y resta si lleva meses publicado.</td>
            </tr>
            <tr>
              <td>Confianza de la renta</td>
              <td>+8 con confianza alta y +4 con confianza media, según el número de comparables.</td>
            </tr>
            <tr>
              <td>Bajada de precio verificada</td>
              <td>0,9 puntos por cada punto de bajada, hasta el 20 %.</td>
            </tr>
            <tr>
              <td>Edificio antiguo</td>
              <td>+3 o +5 puntos por potencial de reforma en edificios anteriores a 1980.</td>
            </tr>
          </tbody>
        </table>
        <h2>Descuento frente a valoración</h2>
        <p>
          La valoración de referencia se construye con precios de compraventa escriturados (Notariado) y el precio por
          metro cuadrado de la zona. El descuento es la diferencia entre el precio pedido y esa referencia. Descartamos
          descuentos fuera de rango creíble porque suelen indicar un error de datos y no una ganga.
        </p>
        <h2>Renta estimada en escalera</h2>
        <p>
          Estimamos el alquiler mensual con comparables de alquiler a unos 500 metros. Si no hay suficientes, usamos el
          €/m² del código postal y, como último recurso, el de la provincia. Cada nivel baja la confianza de la
          estimación y se refleja en el score.
        </p>
        <h2>ROI neto y coste real de compra</h2>
        <p>
          El coste total suma el precio, el ITP de la comunidad autónoma y los gastos de cierre (estimados en un 1 % del
          precio más 300 € de notaría, registro y gestoría). Sobre la renta anual aplicamos una provisión del 18 % para
          IBI, comunidad, seguro, mantenimiento y vacíos:
        </p>
        <p>
          <strong>ROI neto = renta anual × 82 % ÷ (precio + ITP + gastos de cierre)</strong>
        </p>
        <h2>Límites del método</h2>
        <ul>
          <li>Son estimaciones: el estado real del inmueble, la renta efectiva y los costes pueden diferir.</li>
          <li>Donde hay poca muestra de comparables, la confianza es baja y lo indicamos.</li>
          <li>No sustituye a una tasación ni a asesoramiento profesional.</li>
        </ul>
      </Prose>
      <RelatedLinks
        links={[
          { href: "/fuentes-de-datos", title: "Fuentes de datos" },
          { href: "/herramientas/calculadora-rentabilidad-alquiler", title: "Calculadora de rentabilidad" },
          { href: "/guias/rentabilidad/rentabilidad-bruta-vs-neta", title: "Rentabilidad bruta vs neta" },
        ]}
      />
      <FinalCta />
    </>
  );
}
