import Link from "next/link";
import { isAdminEmail } from "@/lib/admin";
import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";

export default async function AdminSinAccesoPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user?.email) {
    redirect("/iniciar-sesion?next=/admin");
  }

  if (isAdminEmail(user.email) || user.app_metadata?.role === "admin") {
    redirect("/admin");
  }

  const email = user.email;

  return (
    <div className="app-boutique flex min-h-screen flex-col items-center justify-center bg-void px-4 text-ink">
      <div className="w-full max-w-md rounded-xl border border-line bg-deep p-6">
        <h1 className="text-xl font-bold">Consola de administración</h1>
        <p className="mt-3 text-sm text-ink-muted">
          Has iniciado sesión como <strong className="text-ink">{email}</strong>. Esta URL es solo para la cuenta
          corporativa de administración.
        </p>
        <p className="mt-3 text-sm text-ink-muted">
          Cierra sesión e inicia con{" "}
          <code className="text-ink">admin.radarinversion@gmail.com</code> en{" "}
          <Link href="/iniciar-sesion?next=/admin" className="text-lime underline">
            iniciar sesión
          </Link>
          .
        </p>
        <section className="mt-6 flex flex-col gap-2">
          <Link href="/app/inicio" className="btn btn-primary text-center">
            Ir a la plataforma inversor
          </Link>
          <p className="text-center text-xs text-ink-muted">
            La consola no comparte menú con Inicio/Oportunidades: usa siempre{" "}
            <Link href="/admin" className="text-lime underline">
              /admin
            </Link>
            .
          </p>
        </section>
      </div>
    </div>
  );
}