import { LegalPage, Pending } from "@/components/marketing/LegalPage";
import { LEGAL } from "@/lib/legal-config";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Política de privacidad de Radar Inversión",
  description: "Qué datos personales tratamos, para qué, durante cuánto tiempo y cómo ejercer tus derechos según el RGPD.",
  path: "/legal/privacidad",
});

export default function Page() {
  return (
    <LegalPage
      title="Política de privacidad"
      intro="Cómo tratamos tus datos personales conforme al Reglamento (UE) 2016/679 (RGPD) y la LOPDGDD."
      path="/legal/privacidad"
    >
      <h2>Responsable del tratamiento</h2>
      <ul>
        <li>
          Responsable: <Pending value={LEGAL.owner} label="titular" />
        </li>
        <li>
          NIF/CIF: <Pending value={LEGAL.taxId} label="NIF/CIF" />
        </li>
        <li>
          Domicilio: <Pending value={LEGAL.address} label="domicilio" />
        </li>
        <li>
          Contacto: <a href={`mailto:${LEGAL.email}`}>{LEGAL.email}</a>
        </li>
      </ul>
      <h2>Datos que tratamos y finalidades</h2>
      <table>
        <thead>
          <tr>
            <th scope="col">Finalidad</th>
            <th scope="col">Datos</th>
            <th scope="col">Base jurídica</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>Gestionar tu cuenta y el acceso</td>
            <td>Correo, contraseña cifrada o identificador de acceso con Google</td>
            <td>Ejecución del contrato</td>
          </tr>
          <tr>
            <td>Prestar el servicio (guardados, alertas, escenarios)</td>
            <td>Preferencias, oportunidades guardadas, alertas configuradas</td>
            <td>Ejecución del contrato</td>
          </tr>
          <tr>
            <td>Gestionar suscripciones y facturación</td>
            <td>Plan contratado, estado de la suscripción</td>
            <td>Ejecución del contrato y obligación legal</td>
          </tr>
          <tr>
            <td>Atender tus consultas</td>
            <td>Correo y contenido del mensaje</td>
            <td>Interés legítimo</td>
          </tr>
          <tr>
            <td>Seguridad y prevención del abuso</td>
            <td>Datos técnicos de conexión</td>
            <td>Interés legítimo</td>
          </tr>
        </tbody>
      </table>
      <h2>Conservación</h2>
      <p>
        Conservamos los datos mientras mantengas la cuenta y, después, durante los plazos legales aplicables. Puedes
        pedir la supresión de tu cuenta en cualquier momento.
      </p>
      <h2>Destinatarios y encargados</h2>
      <p>
        Para prestar el servicio usamos proveedores que actúan como encargados del tratamiento: alojamiento y base de
        datos (Vercel y Supabase), envío de correos transaccionales y, cuando se active, un proveedor de pagos. No
        vendemos tus datos. Si algún proveedor trata datos fuera del Espacio Económico Europeo, lo hace con las garantías
        previstas en el RGPD.
      </p>
      <h2>Tus derechos</h2>
      <p>
        Puedes ejercer los derechos de acceso, rectificación, supresión, oposición, limitación y portabilidad escribiendo
        a <a href={`mailto:${LEGAL.email}`}>{LEGAL.email}</a>. Si consideras que tus derechos no han sido atendidos,
        puedes reclamar ante la Agencia Española de Protección de Datos (aepd.es).
      </p>
      <h2>Menores</h2>
      <p>El servicio está dirigido a personas mayores de 18 años.</p>
      <h2>Cambios</h2>
      <p>Publicaremos aquí cualquier cambio relevante de esta política con su fecha de actualización.</p>
    </LegalPage>
  );
}
