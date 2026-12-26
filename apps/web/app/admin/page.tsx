import Link from "next/link";
import { AdminScrollPage } from "@/components/admin/AdminScrollPage";

export default function AdminHomePage() {
  return (
    <AdminScrollPage>
      <h1 className="text-2xl font-bold text-ink">Consola de administración</h1>
      <p className="mt-2 max-w-xl text-sm text-ink-muted">
        Panel aparte de la plataforma de inversión. Acceso solo con{" "}
        <code className="text-ink">admin.radarinversion@gmail.com</code>.
      </p>
      <p className="mt-4 text-xs text-ink-muted">
        URL directa:{" "}
        <Link href="/admin" className="text-lime underline">
          /admin
        </Link>
      </p>

      <div className="mt-10 grid gap-4 sm:grid-cols-2">
        <Link
          href="/admin/clientes"
          className="rounded-xl border border-line bg-void/60 p-5 transition hover:border-lime/50 hover:bg-raised"
        >
          <h2 className="text-lg font-semibold text-ink">Clientes</h2>
          <p className="mt-2 text-sm text-ink-muted">
            Registros, actividad, suscripciones de pago y uso del plan gratuito.
          </p>
        </Link>
        <Link
          href="/admin/leads"
          className="rounded-xl border border-line bg-void/60 p-5 transition hover:border-lime/50 hover:bg-raised"
        >
          <h2 className="text-lg font-semibold text-ink">Leads</h2>
          <p className="mt-2 text-sm text-ink-muted">Captación de propietarios e inversores.</p>
        </Link>
      </div>
    </AdminScrollPage>
  );
}