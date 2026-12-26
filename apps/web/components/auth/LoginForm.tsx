"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { GOOGLE_AUTH_ENABLED, authErrorMessage, postLoginPath, safeNext } from "@/lib/auth-helpers";
import { createClient } from "@/lib/supabase/client";
import { Divider, Field, FormMessage } from "./fields";
import { GoogleButton } from "./GoogleButton";

export function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const next = safeNext(params.get("next"));
  const urlError = params.get("error");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState<"pw" | "magic" | null>(null);
  const [error, setError] = useState<string | null>(
    urlError ? "El enlace ha caducado o no es válido. Solicita uno nuevo." : null
  );
  const [info, setInfo] = useState<string | null>(null);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy("pw");
    setError(null);
    setInfo(null);
    const { error: err } = await createClient().auth.signInWithPassword({ email: email.trim(), password });
    if (err) {
      setBusy(null);
      setError(authErrorMessage(err.message));
      return;
    }
    try {
      const { data: sessionData } = await createClient().auth.getSession();
      const token = sessionData.session?.access_token;
      if (token) {
        await fetch("/api/me/welcome", { method: "POST", headers: { Authorization: `Bearer ${token}` } });
      }
    } catch {
      /* */
    }
    const { data: userData } = await createClient().auth.getUser();
    router.replace(postLoginPath(userData.user?.email, params.get("next")));
    router.refresh();
  }

  async function magicLink() {
    if (!email.trim()) {
      setError("Escribe tu correo para enviarte el enlace.");
      return;
    }
    setBusy("magic");
    setError(null);
    setInfo(null);
    const { error: err } = await createClient().auth.signInWithOtp({
      email: email.trim(),
      options: { emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}` },
    });
    setBusy(null);
    if (err) setError(authErrorMessage(err.message));
    else setInfo("Te hemos enviado un enlace de acceso. Revisa tu bandeja de entrada.");
  }

  return (
    <div>
      {GOOGLE_AUTH_ENABLED ? (
        <>
          <GoogleButton next={next} onError={(m) => setError(m || null)} />
          <Divider>o con tu correo</Divider>
        </>
      ) : null}
      <form onSubmit={onSubmit} className="space-y-5" noValidate={false}>
        <Field label="Correo electrónico" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        <Field label="Contraseña" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
        <div className="text-right">
          <Link href="/recuperar-contrasena" className="text-sm underline underline-offset-4">
            ¿Has olvidado tu contraseña?
          </Link>
        </div>
        {error ? <FormMessage kind="error">{error}</FormMessage> : null}
        {info ? <FormMessage kind="ok">{info}</FormMessage> : null}
        <Button type="submit" size="lg" className="w-full" disabled={busy !== null}>
          {busy === "pw" ? "Entrando…" : "Iniciar sesión"}
        </Button>
        <Button type="button" variant="secondary" size="lg" className="w-full" onClick={magicLink} disabled={busy !== null}>
          {busy === "magic" ? "Enviando…" : "Enviarme un enlace de acceso"}
        </Button>
      </form>
      <p className="mt-8 text-center text-sm text-[var(--ds-mute)]">
        ¿Aún no tienes cuenta?{" "}
        <Link href="/registro" className="text-[var(--ds-fg)] underline underline-offset-4">
          Crear cuenta gratis
        </Link>
      </p>
    </div>
  );
}
