"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { authErrorMessage } from "@/lib/auth-helpers";
import { createClient } from "@/lib/supabase/client";
import { Field, FormMessage } from "./fields";

export function RecoverForm() {
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const { error: err } = await createClient().auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent("/actualizar-contrasena")}`,
    });
    setBusy(false);
    if (err) setError(authErrorMessage(err.message));
    else setSent(true);
  }

  return (
    <div>
      {sent ? (
        <FormMessage kind="ok">
          Si existe una cuenta con ese correo, recibirás un enlace para crear una nueva contraseña.
        </FormMessage>
      ) : (
        <form onSubmit={onSubmit} className="space-y-5">
          <Field label="Correo electrónico" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          {error ? <FormMessage kind="error">{error}</FormMessage> : null}
          <Button type="submit" size="lg" className="w-full" disabled={busy}>
            {busy ? "Enviando…" : "Enviar enlace"}
          </Button>
        </form>
      )}
      <p className="mt-8 text-center text-sm text-[var(--ds-mute)]">
        <Link href="/iniciar-sesion" className="text-[var(--ds-fg)] underline underline-offset-4">
          Volver a iniciar sesión
        </Link>
      </p>
    </div>
  );
}
