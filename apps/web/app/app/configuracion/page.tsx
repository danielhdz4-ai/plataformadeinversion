"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { AppScrollPage } from "@/components/app/AppScrollPage";
import { StripeCheckoutButton } from "@/components/app/StripeCheckoutButton";
import { PLAN_LIST, type PlanId } from "@/lib/plans";
import { stripePaymentsLive } from "@/lib/stripe/public";
import { authErrorMessage } from "@/lib/auth-helpers";
import { createClient } from "@/lib/supabase/client";
import { useSession } from "@/lib/ui/use-session";
type AccountPayload = {
  id: string;
  email: string | null;
  fullName: string;
  createdAt: string;
  isAdmin: boolean;
  subscriptionsTableReady: boolean;
  subscription: {
    plan: string;
    status: string;
    planName: string;
    priceMonthlyEur: number;
    cancel_at_period_end: boolean;
    current_period_end: string | null;
    provider: string | null;
    provider_customer_id?: string | null;
  };
};

function SettingsCard({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-line bg-surface p-5 md:p-6">
      <h2 className="text-lg font-semibold text-ink">{title}</h2>
      {description && <p className="mt-1 text-sm text-ink-muted">{description}</p>}
      <div className="mt-4">{children}</div>
    </section>
  );
}

export default function ConfiguracionPage() {
  const { loading: sessionLoading, email: sessionEmail } = useSession();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [account, setAccount] = useState<AccountPayload | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [fullName, setFullName] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileMsg, setProfileMsg] = useState<string | null>(null);

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordBusy, setPasswordBusy] = useState(false);
  const [passwordMsg, setPasswordMsg] = useState<string | null>(null);

  const [subBusy, setSubBusy] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState("");
  const [deleteAck, setDeleteAck] = useState(false);
  const [deleteBusy, setDeleteBusy] = useState(false);

  const reload = useCallback(async () => {
    setLoadError(null);
    const res = await fetch("/api/me/account");
    if (res.status === 401) {
      setAccount(null);
      return;
    }
    const body = (await res.json()) as AccountPayload & { error?: string };
    if (!res.ok) {
      setLoadError(body.error ?? "No se pudo cargar la cuenta");
      return;
    }
    setAccount(body);
    setFullName(body.fullName ?? "");
  }, []);

  useEffect(() => {
    if (sessionLoading) return;
    void reload();
  }, [sessionLoading, sessionEmail, reload]);

  useEffect(() => {
    const checkout = searchParams.get("checkout");
    const sessionId = searchParams.get("session_id");
    if (checkout !== "success" || !sessionId) return;
    void (async () => {
      await fetch("/api/stripe/confirm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ session_id: sessionId }),
      });
      void reload();
      router.replace("/app/configuracion", { scroll: false });
    })();
  }, [searchParams, reload, router]);

  async function saveProfile(e: FormEvent) {
    e.preventDefault();
    setSavingProfile(true);
    setProfileMsg(null);
    const res = await fetch("/api/me/account", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ fullName }),
    });
    const body = (await res.json()) as { error?: string };
    setSavingProfile(false);
    if (!res.ok) {
      setProfileMsg(body.error ?? "Error al guardar");
      return;
    }
    setProfileMsg("Datos guardados");
    void reload();
  }

  async function changePassword(e: FormEvent) {
    e.preventDefault();
    setPasswordMsg(null);
    if (newPassword.length < 8) {
      setPasswordMsg("Mínimo 8 caracteres.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordMsg("Las contraseñas no coinciden.");
      return;
    }
    setPasswordBusy(true);
    const { error } = await createClient().auth.updateUser({ password: newPassword });
    setPasswordBusy(false);
    if (error) {
      setPasswordMsg(authErrorMessage(error.message));
      return;
    }
    setNewPassword("");
    setConfirmPassword("");
    setPasswordMsg("Contraseña actualizada.");
  }

  async function openBillingPortal() {
    setSubBusy(true);
    const res = await fetch("/api/stripe/portal", { method: "POST" });
    const body = (await res.json()) as { url?: string; error?: string };
    setSubBusy(false);
    if (!res.ok || !body.url) {
      alert(body.error ?? "No se pudo abrir el portal");
      return;
    }
    window.location.href = body.url;
  }

  async function subscriptionAction(action: "cancel" | "resume" | "downgrade_free") {
    setSubBusy(true);
    const res = await fetch("/api/me/subscription", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action }),
    });
    setSubBusy(false);
    if (!res.ok) {
      const body = (await res.json()) as { error?: string };
      alert(body.error ?? "No se pudo actualizar el plan");
      return;
    }
    void reload();
  }

  async function deleteAccount() {
    if (!deleteAck || deleteConfirm !== "ELIMINAR") return;
    setDeleteBusy(true);
    const res = await fetch("/api/me/account/delete", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ confirm: deleteConfirm }),
    });
    setDeleteBusy(false);
    if (!res.ok) {
      const body = (await res.json()) as { error?: string };
      alert(body.error ?? "No se pudo eliminar la cuenta");
      return;
    }
    await createClient().auth.signOut();
    router.replace("/");
    router.refresh();
  }

  const loggedIn = Boolean(account?.email ?? sessionEmail);

  return (
    <AppScrollPage>
      <div className="mx-auto max-w-3xl space-y-6 pb-10">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-ink-muted">Cuenta</p>
          <h1 className="mt-2 text-3xl font-bold text-ink">Configuración</h1>
          <p className="mt-2 text-sm text-ink-muted">
            Datos de acceso, contraseña, plan con Stripe y preferencias. Puedes contratar o cancelar sin permanencia.
          </p>
        </div>

        {!loggedIn && !sessionLoading && (
          <SettingsCard title="Inicia sesión" description="Para gestionar tu cuenta necesitas una sesión activa.">
            <Link
              href="/iniciar-sesion?next=/app/configuracion"
              className="inline-flex rounded-lg bg-lime px-4 py-2.5 text-sm font-semibold text-lime-ink"
            >
              Iniciar sesión
            </Link>
          </SettingsCard>
        )}

        {loadError && (
          <p className="text-sm text-red-600" role="alert">
            {loadError}
          </p>
        )}

        {loggedIn && account && (
          <>
            <SettingsCard title="Datos del cliente" description="Nombre visible y correo de acceso.">
              <form onSubmit={saveProfile} className="space-y-4">
                <label className="block text-sm">
                  <span className="text-ink-muted">Correo electrónico</span>
                  <input
                    type="email"
                    readOnly
                    value={account.email ?? ""}
                    className="mt-1 w-full rounded-lg border border-line bg-deep px-3 py-2 text-ink opacity-90"
                  />
                </label>
                <label className="block text-sm">
                  <span className="text-ink-muted">Nombre o empresa (opcional)</span>
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-line bg-deep px-3 py-2 text-ink"
                    autoComplete="name"
                    maxLength={120}
                  />
                </label>
                {account.createdAt && (
                  <p className="text-xs text-ink-muted">
                    Cuenta desde {new Date(account.createdAt).toLocaleDateString("es-ES")}
                  </p>
                )}
                <button
                  type="submit"
                  disabled={savingProfile}
                  className="rounded-lg bg-raised px-4 py-2 text-sm font-semibold text-ink disabled:opacity-50"
                >
                  {savingProfile ? "Guardando…" : "Guardar datos"}
                </button>
                {profileMsg && <p className="text-sm text-mint">{profileMsg}</p>}
              </form>
            </SettingsCard>

            <SettingsCard
              title="Seguridad"
              description="Contraseña y recuperación. Si entraste con magic link, define aquí una contraseña."
            >
              <form onSubmit={changePassword} className="space-y-3">
                <label className="block text-sm">
                  <span className="text-ink-muted">Nueva contraseña</span>
                  <input
                    type="password"
                    autoComplete="new-password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-line bg-deep px-3 py-2"
                    minLength={8}
                  />
                </label>
                <label className="block text-sm">
                  <span className="text-ink-muted">Repetir contraseña</span>
                  <input
                    type="password"
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-line bg-deep px-3 py-2"
                  />
                </label>
                <button
                  type="submit"
                  disabled={passwordBusy}
                  className="rounded-lg border border-line px-4 py-2 text-sm font-semibold text-ink"
                >
                  {passwordBusy ? "Actualizando…" : "Cambiar contraseña"}
                </button>
                {passwordMsg && (
                  <p className={`text-sm ${passwordMsg.includes("actualizada") ? "text-mint" : "text-red-600"}`}>
                    {passwordMsg}
                  </p>
                )}
              </form>
              <p className="mt-4 text-sm">
                <Link href="/recuperar-contrasena" className="text-lime underline">
                  Enviar enlace de recuperación al correo
                </Link>
              </p>
            </SettingsCard>

            <SettingsCard title="Plan y suscripción" description="Tu plan actual, cobro con Stripe y cancelación.">
              <ConnectionBlock account={account} />
              {account.isAdmin ? (
                <p className="rounded-lg border border-lime/40 bg-lime/10 px-3 py-2 text-sm text-ink">
                  Cuenta administrador — acceso Plus sin cobro.
                </p>
              ) : (
                <div className="space-y-4">
                  <p className="text-sm text-ink">
                    Plan:{" "}
                    <strong>
                      {account.subscription.planName}
                      {account.subscription.priceMonthlyEur > 0
                        ? ` · ${account.subscription.priceMonthlyEur} €/mes`
                        : ""}
                    </strong>
                    {account.subscription.cancel_at_period_end && (
                      <span className="ml-2 text-ink-muted">(cancelación programada)</span>
                    )}
                  </p>
                  {!account.subscriptionsTableReady && (
                    <p className="text-xs text-amber-700">
                      Falta la tabla <code className="text-ink">subscriptions</code> en Supabase — aplica la migración
                      del repo.
                    </p>
                  )}
                  <div className="flex flex-wrap gap-2">
                    <Link
                      href="/app/premium"
                      className="rounded-lg bg-lime px-4 py-2 text-sm font-semibold text-lime-ink"
                    >
                      Ver todos los planes
                    </Link>
                    {account.subscription.provider_customer_id && (
                      <button
                        type="button"
                        disabled={subBusy}
                        onClick={() => void openBillingPortal()}
                        className="rounded-lg border border-line px-4 py-2 text-sm font-semibold text-ink"
                      >
                        Portal de facturación
                      </button>
                    )}
                    {account.subscription.plan !== "free" && !account.subscription.cancel_at_period_end && (
                      <button
                        type="button"
                        disabled={subBusy}
                        onClick={() => void subscriptionAction("cancel")}
                        className="rounded-lg border border-line px-4 py-2 text-sm font-semibold text-ink"
                      >
                        Cancelar al final del periodo
                      </button>
                    )}
                    {account.subscription.cancel_at_period_end && (
                      <button
                        type="button"
                        disabled={subBusy}
                        onClick={() => void subscriptionAction("resume")}
                        className="rounded-lg border border-line px-4 py-2 text-sm font-semibold text-ink"
                      >
                        Mantener suscripción
                      </button>
                    )}
                    {account.subscription.plan !== "free" && (
                      <button
                        type="button"
                        disabled={subBusy}
                        onClick={() => void subscriptionAction("downgrade_free")}
                        className="rounded-lg border border-line px-4 py-2 text-sm text-ink-muted"
                      >
                        Volver a Gratis
                      </button>
                    )}
                  </div>
                  <div className="grid gap-2 sm:grid-cols-3">
                    {PLAN_LIST.map((p) =>
                      p.id === "free" || account.subscription.plan === p.id ? (
                        <Link
                          key={p.id}
                          href={`/app/premium?plan=${p.id}`}
                          className={`rounded-xl border px-3 py-2 text-center text-xs font-semibold ${
                            account.subscription.plan === p.id ? "border-lime text-lime" : "border-line text-ink-muted"
                          }`}
                        >
                          {p.name}
                        </Link>
                      ) : stripePaymentsLive() ? (
                        <div key={p.id} className="rounded-xl border border-line px-2 py-2">
                          <p className="text-center text-xs font-semibold text-ink">{p.name}</p>
                          <StripeCheckoutButton
                            planId={p.id as Exclude<PlanId, "free">}
                            label={`${p.priceMonthlyEur} €/mes`}
                            className="mt-2 w-full rounded-lg bg-lime py-2 text-center text-[11px] font-semibold text-lime-ink disabled:opacity-50"
                          />
                        </div>
                      ) : (
                        <div key={p.id} className="rounded-xl border border-line px-2 py-2">
                          <p className="text-center text-xs font-semibold text-ink-muted">{p.name}</p>
                          <p className="mt-2 text-center text-[11px] text-ink-muted">Próximamente</p>
                        </div>
                      )
                    )}
                  </div>
                </div>
              )}
            </SettingsCard>

            <SettingsCard title="Alertas y comunicaciones" description="Preferencias de correo operativo.">
              <Link href="/app/alertas" className="text-sm font-medium text-lime underline">
                Gestionar alertas por email →
              </Link>
            </SettingsCard>

            <SettingsCard
              title="Eliminar cuenta"
              description="Borrado permanente de tu usuario, guardados y alertas."
            >
              <label className="flex items-center gap-2 text-sm text-ink-muted">
                <input type="checkbox" checked={deleteAck} onChange={(e) => setDeleteAck(e.target.checked)} />
                Entiendo que esta acción no se puede deshacer
              </label>
              <label className="mt-3 block text-sm">
                <span className="text-ink-muted">Escribe ELIMINAR para confirmar</span>
                <input
                  type="text"
                  value={deleteConfirm}
                  onChange={(e) => setDeleteConfirm(e.target.value)}
                  className="mt-1 w-full max-w-xs rounded-lg border border-red-500/40 bg-deep px-3 py-2 font-mono text-sm"
                  autoComplete="off"
                />
              </label>
              <button
                type="button"
                disabled={deleteBusy || !deleteAck || deleteConfirm !== "ELIMINAR"}
                onClick={() => void deleteAccount()}
                className="mt-4 rounded-lg border border-red-500/50 px-4 py-2 text-sm font-semibold text-red-600 disabled:opacity-40"
              >
                {deleteBusy ? "Eliminando…" : "Eliminar mi cuenta"}
              </button>
            </SettingsCard>
          </>
        )}
      </div>
    </AppScrollPage>
  );
}

function ConnectionBlock({ account }: { account: AccountPayload }) {
  if (account.subscription.provider === "stripe") {
    return (
      <p className="mb-3 text-xs text-ink-muted">
        Cobro con <strong>Stripe</strong>
        {account.subscription.current_period_end
          ? ` · próximo ciclo ${new Date(account.subscription.current_period_end).toLocaleDateString("es-ES")}`
          : ""}
      </p>
    );
  }
  if (stripePaymentsLive()) {
    return (
      <p className="mb-3 rounded-lg border border-line bg-deep px-3 py-2 text-xs text-ink-muted">
        Sin suscripción de pago activa. Elige <strong>Starter</strong> o <strong>Plus</strong> abajo para pagar con
        Stripe de forma segura.
      </p>
    );
  }
  return (
    <p className="mb-3 rounded-lg border border-line bg-deep px-3 py-2 text-xs text-ink-muted">
      Sin suscripción de pago activa.
    </p>
  );
}