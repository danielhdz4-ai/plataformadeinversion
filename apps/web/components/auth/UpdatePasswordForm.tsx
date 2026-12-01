"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { authErrorMessage } from "@/lib/auth-helpers";
import { createClient } from "@/lib/supabase/client";
import { Field, FormMessage } from "./fields";

export function UpdatePasswordForm() {
  const router = useRouter();
  const [ready, setReady] = useState<boolean | null>(null);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    createClient()
      .auth.getUser()
      .then(({ data }) => setReady(Boolean(data.user)))
      .catch(() => setReady(false));
  }, []);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (password.length < 8) return setError("La contraseña debe tener al menos 8 caracteres.");
    if (password !== confirm) return setError("Las contraseñas no coinciden.");
    setBusy(true);
    const { error: err } = await createClient().auth.updateUser({ password });
    setBusy(false);
    if (err) return setError(authErrorMessage(err.message));
    router.replace("/app/inicio");
    router.refresh();
  }

  if (ready === false) {
    return (
      <div className="space-y-5">
        <FormMessage kind="error">El enlace ha caducado o no es válido.</FormMessage>
        <Link href="/recuperar-contrasena" className="text-sm underline underline-offset-4">
          Solicitar un enlace nuevo
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5">
      <Field label="Nueva contraseña" type="password" autoComplete="new-password" required minLength={8} hint="Mínimo 8 caracteres." value={password} onChange={(e) => setPassword(e.target.value)} />
      <Field label="Repite la contraseña" type="password" autoComplete="new-password" required value={confirm} onChange={(e) => setConfirm(e.target.value)} />
      {error ? <FormMessage kind="error">{error}</FormMessage> : null}
      <Button type="submit" size="lg" className="w-full" disabled={busy || ready === null}>
        {busy ? "Guardando…" : "Guardar contraseña"}
      </Button>
    </form>
  );
}
