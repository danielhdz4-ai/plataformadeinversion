"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Field, Frame, NoticeBar, SaveRow, inputCls, type Notice } from "@/components/settings/ui";
import { authErrorMessage } from "@/lib/auth-helpers";
import { createClient } from "@/lib/supabase/client";
import type { User } from "@supabase/supabase-js";

function strength(pw: string): { score: number; label: string } {
  let score = 0;
  if (pw.length >= 8) score++;
  if (pw.length >= 12) score++;
  if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) score++;
  if (/\d/.test(pw) && /[^A-Za-z0-9]/.test(pw)) score++;
  return { score, label: ["Muy débil", "Débil", "Aceptable", "Buena", "Excelente"][score]! };
}

const PROVIDER_LABEL: Record<string, string> = { email: "Correo y contraseña", google: "Google" };

export function SecuritySection({ user }: { user: User }) {
  const router = useRouter();
  const providers = (user.identities ?? []).map((i) => i.provider);
  const hasPassword = providers.includes("email");

  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [repeat, setRepeat] = useState("");
  const [pwBusy, setPwBusy] = useState(false);
  const [pwNotice, setPwNotice] = useState<Notice>(null);

  const [newEmail, setNewEmail] = useState("");
  const [mailBusy, setMailBusy] = useState(false);
  const [mailNotice, setMailNotice] = useState<Notice>(null);

  const [sessBusy, setSessBusy] = useState(false);
  const [sessNotice, setSessNotice] = useState<Notice>(null);

  const st = strength(next);

  async function changePassword(e: React.FormEvent) {
    e.preventDefault();
    setPwNotice(null);
    if (next.length < 8) return setPwNotice({ tone: "error", text: "La contraseña debe tener al menos 8 caracteres." });
    if (next !== repeat) return setPwNotice({ tone: "error", text: "Las contraseñas no coinciden." });
    setPwBusy(true);
    const supabase = createClient();
    if (hasPassword) {
      const check = await supabase.auth.signInWithPassword({ email: user.email ?? "", password: current });
      if (check.error) {
        setPwBusy(false);
        return setPwNotice({ tone: "error", text: "La contraseña actual no es correcta." });
      }
    }
    const { error } = await supabase.auth.updateUser({ password: next });
    setPwBusy(false);
    if (error) return setPwNotice({ tone: "error", text: authErrorMessage(error.message) });
    setCurrent("");
    setNext("");
    setRepeat("");
    setPwNotice({ tone: "ok", text: hasPassword ? "Contraseña actualizada." : "Contraseña creada. Ya puedes entrar también con tu correo." });
  }

  async function changeEmail(e: React.FormEvent) {
    e.preventDefault();
    setMailNotice(null);
    const value = newEmail.trim().toLowerCase();
    if (!/^\S+@\S+\.\S+$/.test(value)) return setMailNotice({ tone: "error", text: "El correo no es válido." });
    if (value === user.email?.toLowerCase()) return setMailNotice({ tone: "error", text: "Ese ya es tu correo actual." });
    setMailBusy(true);
    const { error } = await createClient().auth.updateUser(
      { email: value },
      { emailRedirectTo: `${window.location.origin}/auth/callback?next=/app/ajustes` }
    );
    setMailBusy(false);
    if (error) return setMailNotice({ tone: "error", text: authErrorMessage(error.message) });
    setNewEmail("");
    setMailNotice({ tone: "ok", text: "Te hemos enviado un enlace de confirmación. El cambio se aplica al confirmarlo." });
  }

  async function signOutScope(scope: "others" | "global") {
    setSessBusy(true);
    setSessNotice(null);
    const { error } = await createClient().auth.signOut({ scope });
    setSessBusy(false);
    if (error) return setSessNotice({ tone: "error", text: "No se pudo cerrar la sesión. Inténtalo de nuevo." });
    if (scope === "global") {
      router.replace("/");
      router.refresh();
      return;
    }
    setSessNotice({ tone: "ok", text: "Se han cerrado las sesiones en otros dispositivos." });
  }

  return (
    <div className="space-y-10">
      <form onSubmit={changePassword}>
        <Frame
          title={hasPassword ? "Cambiar contraseña" : "Crear contraseña"}
          description={
            hasPassword
              ? "Por seguridad te pedimos la contraseña actual."
              : "Accedes con Google. Crea una contraseña si también quieres entrar con tu correo."
          }
        >
          <div className="grid max-w-xl gap-5">
            {hasPassword && (
              <Field label="Contraseña actual">
                {(id) => (
                  <input
                    id={id}
                    type="password"
                    className={inputCls}
                    autoComplete="current-password"
                    value={current}
                    onChange={(e) => setCurrent(e.target.value)}
                    required
                  />
                )}
              </Field>
            )}
            <Field label="Nueva contraseña" hint="Mínimo 8 caracteres. Mejor con mayúsculas, números y símbolos.">
              {(id) => (
                <>
                  <input
                    id={id}
                    type="password"
                    className={inputCls}
                    autoComplete="new-password"
                    value={next}
                    onChange={(e) => setNext(e.target.value)}
                    required
                  />
                  {next && (
                    <div className="mt-2 flex items-center gap-3" aria-live="polite">
                      <div className="flex flex-1 gap-1" aria-hidden>
                        {[0, 1, 2, 3].map((i) => (
                          <span
                            key={i}
                            className={`h-[3px] flex-1 rounded-full ${i < st.score ? "bg-lime" : "bg-line"}`}
                          />
                        ))}
                      </div>
                      <span className="text-[11px] text-ink-muted">{st.label}</span>
                    </div>
                  )}
                </>
              )}
            </Field>
            <Field label="Repite la nueva contraseña">
              {(id) => (
                <input
                  id={id}
                  type="password"
                  className={inputCls}
                  autoComplete="new-password"
                  value={repeat}
                  onChange={(e) => setRepeat(e.target.value)}
                  required
                />
              )}
            </Field>
          </div>
          <SaveRow busy={pwBusy} label={hasPassword ? "Actualizar contraseña" : "Crear contraseña"} notice={pwNotice} />
        </Frame>
      </form>

      <form onSubmit={changeEmail}>
        <Frame title="Correo de acceso" description={`Tu correo actual es ${user.email ?? "—"}.`}>
          <div className="max-w-xl">
            <Field label="Nuevo correo">
              {(id) => (
                <input
                  id={id}
                  type="email"
                  className={inputCls}
                  autoComplete="email"
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  required
                />
              )}
            </Field>
          </div>
          <SaveRow busy={mailBusy} label="Cambiar correo" notice={mailNotice} />
        </Frame>
      </form>

      <Frame title="Métodos de acceso">
        <ul className="divide-y divide-line">
          {providers.map((p) => (
            <li key={p} className="flex items-center justify-between py-3 text-sm">
              <span className="text-ink">{PROVIDER_LABEL[p] ?? p}</span>
              <span className="eyebrow text-lime">Conectado</span>
            </li>
          ))}
          {providers.length === 0 && <li className="py-3 text-sm text-ink-muted">Sin métodos registrados.</li>}
        </ul>
      </Frame>

      <Frame title="Sesiones" description="Si has iniciado sesión en un equipo que no es tuyo, ciérrala desde aquí.">
        <div className="flex flex-wrap items-center gap-3">
          <button type="button" disabled={sessBusy} onClick={() => signOutScope("others")} className="btn btn-secondary">
            Cerrar otras sesiones
          </button>
          <button type="button" disabled={sessBusy} onClick={() => signOutScope("global")} className="btn btn-ghost">
            Cerrar sesión en todos los dispositivos
          </button>
          <NoticeBar notice={sessNotice} />
        </div>
      </Frame>
    </div>
  );
}
