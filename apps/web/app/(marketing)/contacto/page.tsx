import { PageHero } from "@/components/marketing/PageHero";
import { Prose } from "@/components/marketing/Prose";
import { RelatedLinks } from "@/components/marketing/RelatedLinks";
import { LEGAL } from "@/lib/legal-config";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Contacto con Radar Inversión",
  description: "Escríbenos para dudas sobre la plataforma, tu cuenta o tu suscripción. Respondemos por correo electrónico.",
  path: "/contacto",
});

export default function ContactoPage() {
  return (
    <>
      <PageHero
        eyebrow="Contacto"
        title="Contacto: hablemos de tu proyecto de inversión"
        intro="Para dudas sobre la plataforma, tu cuenta o tu suscripción, escríbenos por correo."
        crumbs={[{ name: "Contacto", path: "/contacto" }]}
        updated="29 de noviembre de 2026"
      />
      <Prose>
        <h2>Correo electrónico</h2>
        <p>
          <a href={`mailto:${LEGAL.email}`}>{LEGAL.email}</a>
        </p>
        <p>Indica el asunto de tu consulta y, si es sobre tu cuenta, el correo con el que te registraste.</p>
        <h2>Antes de escribir</h2>
        <ul>
          <li>
            La mayoría de dudas sobre el score y los datos se resuelven en la <a href="/metodologia">metodología</a> y en
            las <a href="/faq">preguntas frecuentes</a>.
          </li>
          <li>Radar Inversión no tramita compraventas ni da asesoramiento financiero.</li>
          <li>Para contactar con un vendedor, usa el enlace al anuncio original de cada oportunidad.</li>
        </ul>
      </Prose>
      <RelatedLinks
        links={[
          { href: "/faq", title: "Preguntas frecuentes" },
          { href: "/precios", title: "Planes y precios" },
          { href: "/legal/privacidad", title: "Privacidad" },
        ]}
      />
    </>
  );
}
