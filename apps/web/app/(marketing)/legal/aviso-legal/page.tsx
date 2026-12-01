import { LegalPage, Pending } from "@/components/marketing/LegalPage";
import { HONORARIOS_FALLBACK, LEGAL, RISK_NOTICE } from "@/lib/legal-config";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Aviso legal de Radar Inversión",
  description: "Datos identificativos del titular, condiciones de uso del sitio y limitación de responsabilidad de Radar Inversión.",
  path: "/legal/aviso-legal",
});

export default function Page() {
  return (
    <LegalPage
      title="Aviso legal"
      intro="Información del titular del sitio y condiciones generales de uso, conforme a la Ley 34/2002 (LSSI-CE)."
      path="/legal/aviso-legal"
    >
      <h2>Titular del sitio</h2>
      <ul>
        <li>
          Nombre o razón social: <Pending value={LEGAL.owner} label="titular" />
        </li>
        <li>
          NIF/CIF: <Pending value={LEGAL.taxId} label="NIF/CIF" />
        </li>
        <li>
          Domicilio: <Pending value={LEGAL.address} label="domicilio" />
        </li>
        <li>
          Registro: <Pending value={LEGAL.registry} label="datos registrales" />
        </li>
        <li>
          Correo electrónico: <a href={`mailto:${LEGAL.email}`}>{LEGAL.email}</a>
        </li>
        <li>Sitio web: {LEGAL.domain}</li>
      </ul>
      <h2>Objeto</h2>
      <p>
        {LEGAL.brand} es una plataforma de información y análisis de oportunidades inmobiliarias. El acceso al sitio
        implica la aceptación de estas condiciones.
      </p>
      <h2>Naturaleza de la información</h2>
      <p>{RISK_NOTICE}</p>
      <p>
        Los datos de los anuncios proceden de terceros y pueden contener errores u omisiones. Las valoraciones, rentas y
        rentabilidades son estimaciones. El usuario debe verificar la información con el vendedor y con profesionales
        independientes antes de tomar decisiones.
      </p>
      <h2>Propiedad intelectual</h2>
      <p>
        Los textos, el diseño, la marca, el software y la metodología de {LEGAL.brand} están protegidos por la
        legislación de propiedad intelectual e industrial. Los anuncios y fotografías de terceros pertenecen a sus
        titulares y se enlazan a su origen.
      </p>
      <h2>Responsabilidad</h2>
      <p>
        {LEGAL.brand} no garantiza la disponibilidad continua del servicio ni la exactitud de los datos de terceros, y no
        responde de los daños derivados de decisiones tomadas a partir de la información publicada, salvo en los casos
        que la ley no permita excluir.
      </p>
      <h2>Enlaces</h2>
      <p>
        El sitio contiene enlaces a páginas de terceros. {LEGAL.brand} no controla ni responde de sus contenidos o
        políticas.
      </p>
      <h2>Captación de inmuebles y honorarios</h2>
      <p>
        {LEGAL.brand} puede actuar como canal de presentación confidencial entre propietarios e inversores patrimoniales.
        {LEGAL.registry
          ? ` Actividad sujeta a la normativa de intermediación inmobiliaria (registro: ${LEGAL.registry}).`
          : " Los datos registrales de intermediación se publicarán cuando estén disponibles."}
      </p>
      <p>{LEGAL.honorariosCopy ?? HONORARIOS_FALLBACK}</p>
      <h2>Legislación y jurisdicción</h2>
      <p>
        Este aviso se rige por la legislación española. Para cualquier controversia, y salvo norma imperativa en favor del
        consumidor, serán competentes los juzgados y tribunales del domicilio del titular.
      </p>
    </LegalPage>
  );
}
