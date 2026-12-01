"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { UserAvatar } from "@/components/app/UserAvatar";
import { PlanSection } from "@/components/settings/PlanSection";
import { PreferencesSection } from "@/components/settings/PreferencesSection";
import { PrivacySection } from "@/components/settings/PrivacySection";
import { ProfileSection } from "@/components/settings/ProfileSection";
import { SecuritySection } from "@/components/settings/SecuritySection";
import { prefsFromUser } from "@/lib/profile";
import { useEntitlements } from "@/lib/ui/use-entitlements";
import { useSession } from "@/lib/ui/use-session";

const TABS = [
  { id: "perfil", label: "Perfil" },
  { id: "seguridad", label: "Seguridad" },
  { id: "plataforma", label: "Preferencias" },
  { id: "notificaciones", label: "Notificaciones" },
  { id: "plan", label: "Plan y facturación" },
  { id: "privacidad", label: "Datos y privacidad" },
] as const;

type TabId = (typeof TABS)[number]["id"];

function SettingsView() {
  const params = useSearchParams();
  const router = useRouter();
  const { loading, user, profile, email, isAdmin } = useSession();
  const ent = useEntitlements();
  const requested = params.get("tab");
  const tab: TabId = TABS.some((t) => t.id === requested) ? (requested as TabId) : "perfil";

  return (
    <div className="flex h-full min-h-0 flex-1 flex-col overflow-hidden bg-void">
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        <div className="mx-auto w-full max-w-5xl px-4 pb-24 pt-8 lg:px-8">
          <p className="eyebrow">Tu cuenta</p>
          <h1 className="mt-3">Ajustes</h1>
          <p className="mt-2 max-w-2xl text-sm text-ink-muted">
            Gestiona tu perfil, tu seguridad y cómo quieres que funcione la plataforma.
          </p>

          {loading ? (
            <div className="mt-10 space-y-4" aria-busy="true">
              <div className="shimmer h-24 rounded-md border border-line" />
              <div className="shimmer h-64 rounded-md border border-line" />
            </div>
          ) : !user || !profile ? (
            <div className="frame mt-12 max-w-xl">
              <h2 className="frame-legend">Inicia sesión</h2>
              <p className="text-sm text-ink-muted">
                Para gestionar tu perfil, foto y contraseña necesitas una cuenta. Es gratis y tarda un minuto.
              </p>
              <div className="mt-5 flex gap-3">
                <Link href="/iniciar-sesion?next=/app/ajustes" className="btn btn-primary">
                  Iniciar sesión
                </Link>
                <Link href="/registro?next=/app/ajustes" className="btn btn-ghost">
                  Crear cuenta
                </Link>
              </div>
            </div>
          ) : (
            <div className="mt-10 grid gap-10 lg:grid-cols-[220px_minmax(0,1fr)]">
              <aside className="lg:sticky lg:top-0 lg:self-start">
                <div className="mb-5 flex items-center gap-3 border-b border-line pb-5">
                  <UserAvatar name={profile.fullName} email={email} url={profile.avatarUrl} size={44} />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-ink">{profile.fullName || "Tu cuenta"}</p>
                    <p className="truncate text-[11px] text-ink-muted">
                      {email}
                      {ent.isPaid && (
                        <span className="ml-2 rounded-sm border border-lime/40 px-1 py-px text-[9px] font-bold uppercase tracking-widest text-lime">
                          Plus
                        </span>
                      )}
                    </p>
                    {isAdmin && <p className="eyebrow mt-1 text-lime">Administrador</p>}
                  </div>
                </div>
                <nav aria-label="Secciones de ajustes" className="flex gap-1 overflow-x-auto lg:flex-col">
                  {TABS.map((t) => {
                    const active = t.id === tab;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        aria-current={active ? "page" : undefined}
                        onClick={() => router.replace(`/app/ajustes?tab=${t.id}`, { scroll: false })}
                        className={`shrink-0 border-l px-4 py-2.5 text-left text-[13px] transition ${
                          active
                            ? "border-lime text-lime"
                            : "border-line text-ink-muted hover:border-ink/50 hover:text-ink"
                        }`}
                      >
                        {t.label}
                      </button>
                    );
                  })}
                </nav>
              </aside>

              <div className="min-w-0">
                {tab === "perfil" && <ProfileSection key={user.id} user={user} profile={profile} />}
                {tab === "seguridad" && <SecuritySection user={user} />}
                {tab === "plataforma" && <PreferencesSection prefs={prefsFromUser(user)} mode="plataforma" />}
                {tab === "notificaciones" && <PreferencesSection prefs={prefsFromUser(user)} mode="notificaciones" />}
                {tab === "plan" && <PlanSection isAdmin={isAdmin} email={email} />}
                {tab === "privacidad" && <PrivacySection user={user} profile={profile} prefs={prefsFromUser(user)} />}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function AjustesPage() {
  return (
    <Suspense>
      <SettingsView />
    </Suspense>
  );
}
