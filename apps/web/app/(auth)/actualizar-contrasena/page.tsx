import { AuthShell } from "@/components/auth/AuthShell";
import { UpdatePasswordForm } from "@/components/auth/UpdatePasswordForm";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Nueva contraseña",
  description: "Crea una nueva contraseña para tu cuenta de Radar Inversión.",
  path: "/actualizar-contrasena",
  noindex: true,
});

export default function Page() {
  return (
    <AuthShell title="Crea una nueva contraseña">
      <UpdatePasswordForm />
    </AuthShell>
  );
}
