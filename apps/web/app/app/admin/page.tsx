import Link from "next/link";
import { AppScrollPage } from "@/components/app/AppScrollPage";

export default function AdminHomePage() {
  return (
    <AppScrollPage>
      <h1 className="text-2xl font-bold text-ink">Administración</h1>
      <p className="mt-2 text-sm text-ink-muted">
        Solo cuentas autorizadas (<code className="text-ink">admin.radarinversion@gmail.com</code>).
      </p>

      <p className="mt-6 text-xs text-ink-muted/75">Inicia sesión con la cuenta autorizada desde el menú de usuario o en Ajustes.</p>

      <hr className="sr-only" />
      <div className="mt-8 grid gap-4 sm:grid-cols-2">
        <Link
          href="/app/admin/clientes"
          className="rounded-xl border border-line bg-deep p-5 transition hover:border-lime/50 hover:bg-raised"
        >
          <h2 className="text-lg font-semibold text-ink">Clientes</h2>
          <p className="mt-2 text-sm text-ink-muted">
            Registros, actividad, suscripciones Stripe y uso del plan gratuito.
          </p>
        </Link>
        <Link
          href="/app/admin/leads"
          className="rounded-xl border border-line bg-deep p-5 transition hover:border-lime/50 hover:bg-raised"
        >
          <h2 className="text-lg font-semibold text-ink">Leads</h2>
          <p className="mt-2 text-sm text-ink-muted">Captación propietarios e inversores, estados y notas.</p>
        </Link>
      </div>
    </AppScrollPage>
  );
}