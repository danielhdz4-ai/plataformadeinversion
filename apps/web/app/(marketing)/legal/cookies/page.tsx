import { CookieSettingsButton } from "@/components/marketing/CookieSettingsButton";
import { LegalPage } from "@/components/marketing/LegalPage";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Política de cookies de Radar Inversión",
  description: "Qué cookies y almacenamiento local usa Radar Inversión, para qué sirven y cómo cambiar tu elección cuando quieras.",
  path: "/legal/cookies",
});

export default function Page() {
  return (
    <LegalPage
      title="Política de cookies"
      intro="Qué almacenamos en tu navegador y cómo puedes cambiar tu elección en cualquier momento."
      path="/legal/cookies"
    >
      <h2>Qué son</h2>
      <p>
        Son pequeños archivos o registros que un sitio guarda en tu dispositivo. Usamos el almacenamiento del navegador
        solo para lo imprescindible y, si lo aceptas, para medir el uso del sitio.
      </p>
      <h2>Qué usamos</h2>
      <table>
        <thead>
          <tr>
            <th scope="col">Nombre</th>
            <th scope="col">Tipo</th>
            <th scope="col">Finalidad</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>ri-cookie-consent</td>
            <td>Técnica</td>
            <td>Recordar tu decisión sobre cookies.</td>
          </tr>
          <tr>
            <td>sb-*-auth-token</td>
            <td>Técnica</td>
            <td>Mantener tu sesión iniciada de forma segura.</td>
          </tr>
        </tbody>
      </table>
      <p>
        Actualmente no cargamos cookies analíticas ni publicitarias. Si en el futuro lo hiciéramos, solo se activarían
        con tu consentimiento previo.
      </p>
      <h2>Cambiar tu elección</h2>
      <p>Puedes reabrir el panel de preferencias cuando quieras.</p>
      <p>
        <CookieSettingsButton />
      </p>
      <p>También puedes borrar los datos del sitio desde la configuración de tu navegador.</p>
    </LegalPage>
  );
}
