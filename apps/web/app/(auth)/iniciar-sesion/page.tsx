import { Suspense } from "react";
import { AuthShell } from "@/components/auth/AuthShell";
import { LoginForm } from "@/components/auth/LoginForm";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Iniciar sesión",
  description: "Accede a tu cuenta de Radar Inversión.",
  path: "/iniciar-sesion",
  noindex: true,
});

export default function IniciarSesionPage() {
  return (
    <AuthShell title="Bienvenido de nuevo" subtitle="Accede a tu radar de oportunidades.">
      <Suspense>
        <LoginForm />
      </Suspense>
    </AuthShell>
  );
}
