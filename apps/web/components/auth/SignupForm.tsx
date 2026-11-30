"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Pill } from "@/components/ui/Pill";
import { GOOGLE_AUTH_ENABLED, authErrorMessage } from "@/lib/auth-helpers";
import { PLANS, parsePlanParam } from "@/lib/plans";
import { createClient } from "@/lib/supabase/client";
import { Divider, Field, FormMessage } from "./fields";
import { GoogleButton } from "./GoogleButton";

export function SignupForm() {
  const router = useRouter();
  const params = useSearchParams();
  const plan = parsePlanParam(params.get("plan")) ?? "free";
  const next = plan === "free" ? "/app/inicio" : `/app/premium?plan=${plan}`;
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [terms, setTerms] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (password.length < 8) {
      setError("La contraseña debe tener al menos 8 caracteres.");
      return;
    }
    if (!terms) {
      setError("Debes aceptar los términos y la política de privacidad.");
      return;
    }
    setBusy(true);
    const supabase = createClient();
    const trimmed = email.trim();
    const { data, error: err } = await supabase.auth.signUp({
      email: trimmed,
      password,
      options: {
        emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`,
        data: { plan_intent: plan, terms_accepted_at: new Date().toISOString() },
      },
    });
    if (err) {
      setBusy(false);
      setError(authErrorMessage(err.message));
      return;
    }

    let hasSession = Boolean(data.session);
    if (!hasSession && data.user) {
      const { data: signIn, error: signInErr } = await supabase.auth.signInWithPassword({
        email: trimmed,
        password,
      });
      if (!signInErr && signIn.session) hasSession = true;
    }

    if (hasSession) {
      try {
        const { data: sessionData } = await supabase.auth.getSession();
        const token = sessionData.session?.access_token;
        await fetch("/api/me/welcome", {
          method: "POST",
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        });
      } catch {
        /* welcome es best-effort; idempotente en servidor */
      }
      setBusy(false);
      router.replace(next);
      router.refresh();
      return;
    }

    setBusy(false);
    setSent(true);
  }

  if (sent) {
    return (
      <div className="space-y-5">
        <FormMessage kind="ok">
          Te hemos enviado un correo a <strong>{email}</strong> para confirmar la cuenta. Al confirmar entrarás en la
          plataforma y recibirás otro correo de <strong>bienvenida</strong> con enlaces útiles.
        </FormMessage>
        <p className="text-sm text-[var(--ds-mute)]">
          ¿No lo ves? Revisa la carpeta de spam o{" "}
          <button type="button" className="underline underline-offset-4" onClick={() => setSent(false)}>
            prueba con otro correo
          </button>
          .
        </p>
        <Button href={`/iniciar-sesion?next=${encodeURIComponent(next)}`} size="lg" className="w-full">
          Ya confirmé — iniciar sesión
        </Button>
        <p className="text-center text-xs text-[var(--ds-mute)]">
          Tras confirmar, entras con plan <strong>Gratis</strong>: ves oportunidades con límites, 1 scan/mes y sin análisis IA.
        </p>
      </div>
    );
  }

  return (
    <div>
      {plan !== "free" ? (
        <div className="mb-6 flex flex-wrap items-center gap-3 rounded-tile border border-[var(--ds-line-strong)] p-4 text-sm">
          <Pill variant="lime">Plan {PLANS[plan].name}</Pill>
          <span>
            {PLANS[plan].priceMonthlyEur} €/mes · sin permanencia.{" "}
            <Link href="/precios" className="underline underline-offset-4">
              Cambiar
            </Link>
          </span>
        </div>
      ) : null}
      {GOOGLE_AUTH_ENABLED ? (
        <>
          <GoogleButton next={next} onError={(m) => setError(m || null)} />
          <Divider>o con tu correo</Divider>
        </>
      ) : null}
      <form onSubmit={onSubmit} className="space-y-5">
        <Field label="Correo electrónico" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        <Field
          label="Contraseña"
          type="password"
          autoComplete="new-password"
          required
          minLength={8}
          hint="Mínimo 8 caracteres."
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <label className="flex items-start gap-3 text-sm">
          <input type="checkbox" checked={terms} onChange={(e) => setTerms(e.target.checked)} className="mt-1 h-4 w-4" />
          <span>
            Acepto los{" "}
            <Link href="/legal/terminos" className="underline underline-offset-4">
              términos
            </Link>{" "}
            y la{" "}
            <Link href="/legal/privacidad" className="underline underline-offset-4">
              política de privacidad
            </Link>
            .
          </span>
        </label>
        {error ? <FormMessage kind="error">{error}</FormMessage> : null}
        <Button type="submit" size="lg" className="w-full" disabled={busy}>
          {busy ? "Creando cuenta…" : plan === "free" ? "Crear cuenta gratis" : `Crear cuenta y continuar con ${PLANS[plan].name}`}
        </Button>
      </form>
      <p className="mt-8 text-center text-sm text-[var(--ds-mute)]">
        ¿Ya tienes cuenta?{" "}
        <Link href="/iniciar-sesion" className="text-[var(--ds-fg)] underline underline-offset-4">
          Inicia sesión
        </Link>
      </p>
    </div>
  );
}
