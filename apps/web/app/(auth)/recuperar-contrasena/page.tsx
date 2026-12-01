import { AuthShell } from "@/components/auth/AuthShell";
import { RecoverForm } from "@/components/auth/RecoverForm";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Recuperar contraseña",
  description: "Recupera el acceso a tu cuenta de Radar Inversión.",
  path: "/recuperar-contrasena",
  noindex: true,
});

export default function Page() {
  return (
    <AuthShell title="Recupera tu contraseña" subtitle="Te enviaremos un enlace para crear una nueva.">
      <RecoverForm />
    </AuthShell>
  );
}
