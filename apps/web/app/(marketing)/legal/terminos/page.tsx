import { LegalPage } from "@/components/marketing/LegalPage";
import { LEGAL } from "@/lib/legal-config";
import { PLAN_LIST } from "@/lib/plans";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Términos y condiciones de uso y cancelación",
  description: "Condiciones del servicio de Radar Inversión: planes, pagos, cancelación, límites de uso y responsabilidad.",
  path: "/legal/terminos",
});

export default function Page() {
  return (
    <LegalPage
      title="Términos y condiciones"
      intro="Condiciones que regulan el uso de la plataforma y la contratación de los planes de suscripción."
      path="/legal/terminos"
    >
      <h2>Servicio</h2>
      <p>
        {LEGAL.brand} ofrece acceso a una plataforma de análisis de oportunidades inmobiliarias. No intermediamos en
        compraventas, no tasamos inmuebles ni prestamos asesoramiento financiero, fiscal o jurídico.
      </p>
      <h2>Cuenta</h2>
      <p>
        Debes facilitar datos veraces, ser mayor de edad y mantener la confidencialidad de tus credenciales. Eres
        responsable de la actividad realizada desde tu cuenta.
      </p>
      <h2>Planes y precios</h2>
      <ul>
        {PLAN_LIST.map((p) => (
          <li key={p.id}>
            <strong>{p.name}:</strong> {p.priceMonthlyEur === 0 ? "gratuito" : `${p.priceMonthlyEur} € al mes`}.
          </li>
        ))}
      </ul>
      <p>
        Los precios incluyen los impuestos aplicables cuando corresponda. Los límites de cada plan (guardados, alertas,
        análisis) se detallan en la página de precios y pueden ajustarse con aviso previo.
      </p>
      <h2>Pago y renovación</h2>
      <p>
        Las suscripciones de pago se facturan por meses naturales y se renuevan automáticamente hasta que las canceles. El
        cobro lo gestiona un proveedor de pagos externo; no almacenamos los datos completos de tu tarjeta.
      </p>
      <h2>Cancelación y desistimiento</h2>
      <p>
        Puedes cancelar cuando quieras desde tu cuenta, sin permanencia. Conservarás el acceso hasta el final del periodo
        ya pagado. Si eres consumidor, dispones de 14 días para desistir del contrato salvo que hayas solicitado el inicio
        inmediato del servicio y lo hayas consumido en los términos previstos por la ley. Para cualquier gestión escribe a{" "}
        <a href={`mailto:${LEGAL.email}`}>{LEGAL.email}</a>.
      </p>
      <h2>Uso aceptable</h2>
      <p>
        Queda prohibido extraer masivamente los datos de la plataforma, revenderlos, eludir los límites del plan o usar el
        servicio con fines ilícitos.
      </p>
      <h2>Responsabilidad</h2>
      <p>
        La información es orientativa y se basa en datos públicos y estimaciones. {LEGAL.brand} no garantiza resultados ni
        rentabilidades y no responde de las decisiones de inversión del usuario, salvo en los casos en que la ley impida
        excluir la responsabilidad.
      </p>
      <h2>Modificaciones</h2>
      <p>
        Podemos actualizar estos términos. Los cambios relevantes se comunicarán con antelación razonable y no afectarán
        al periodo ya pagado.
      </p>
      <h2>Ley aplicable</h2>
      <p>Estos términos se rigen por la ley española.</p>
    </LegalPage>
  );
}
