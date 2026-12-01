import { Suspense } from "react";
import { AuthShell } from "@/components/auth/AuthShell";
import { SignupForm } from "@/components/auth/SignupForm";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Crear cuenta gratis",
  description: "Crea tu cuenta gratuita en Radar Inversión y accede al radar de oportunidades inmobiliarias.",
  path: "/registro",
  noindex: true,
});

export default function RegistroPage() {
  return (
    <AuthShell title="Crea tu cuenta" subtitle="Gratis, sin tarjeta y sin permanencia.">
      <Suspense>
        <SignupForm />
      </Suspense>
    </AuthShell>
  );
}
