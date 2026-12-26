import { Suspense } from "react";
import { AuthShell } from "@/components/auth/AuthShell";
import { LoginForm } from "@/components/auth/LoginForm";
import { RedirectAdminIfLoggedIn } from "@/components/auth/RedirectAdminIfLoggedIn";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Iniciar sesión",
  description: "Accede a tu cuenta de Radar Inversión.",
  path: "/iniciar-sesion",
  noindex: true,
});

export default function IniciarSesionPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  return (
    <AuthShell title="Bienvenido de nuevo" subtitle="Accede a tu radar de oportunidades.">
      <Suspense>
        <AdminLoginGate searchParams={searchParams} />
      </Suspense>
    </AuthShell>
  );
}

async function AdminLoginGate({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const sp = await searchParams;
  return (
    <>
      <RedirectAdminIfLoggedIn nextPath={sp.next ?? null} />
      <LoginForm />
    </>
  );
}
