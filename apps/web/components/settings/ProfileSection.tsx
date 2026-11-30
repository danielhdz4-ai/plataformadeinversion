"use client";

import { useState } from "react";
import { AvatarUploader } from "@/components/settings/AvatarUploader";
import { Field, Frame, SaveRow, inputCls, type Notice } from "@/components/settings/ui";
import { PROFILE_KINDS, type Profile, type ProfileKind } from "@/lib/profile";
import { createClient } from "@/lib/supabase/client";
import type { User } from "@supabase/supabase-js";

export function ProfileSection({ user, profile }: { user: User; profile: Profile }) {
  const [form, setForm] = useState({
    fullName: profile.fullName,
    phone: profile.phone,
    company: profile.company,
    taxId: profile.taxId,
    city: profile.city,
    kind: profile.kind as ProfileKind,
  });
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<Notice>(null);
  const set = <K extends keyof typeof form>(k: K, v: (typeof form)[K]) => setForm((f) => ({ ...f, [k]: v }));
  const dirty = (Object.keys(form) as (keyof typeof form)[]).some((k) => form[k] !== profile[k]);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setNotice(null);
    const { error } = await createClient().auth.updateUser({
      data: {
        full_name: form.fullName.trim(),
        phone_number: form.phone.trim(),
        company: form.company.trim(),
        tax_id: form.taxId.trim(),
        city: form.city.trim(),
        profile_kind: form.kind,
      },
    });
    setBusy(false);
    setNotice(
      error
        ? { tone: "error", text: "No se pudieron guardar los cambios. Inténtalo de nuevo." }
        : { tone: "ok", text: "Perfil guardado." }
    );
  }

  return (
    <div className="space-y-10">
      <Frame title="Foto de cuenta">
        <AvatarUploader userId={user.id} name={profile.fullName} email={user.email ?? null} url={profile.avatarUrl} />
      </Frame>

      <form onSubmit={save}>
        <Frame
          title="Datos personales"
          description="Se usan para personalizar la plataforma y, si lo indicas, para emitir facturas."
        >
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Nombre completo">
              {(id) => (
                <input
                  id={id}
                  className={inputCls}
                  value={form.fullName}
                  autoComplete="name"
                  onChange={(e) => set("fullName", e.target.value)}
                />
              )}
            </Field>
            <Field label="Correo electrónico" hint="Para cambiarlo ve a Seguridad.">
              {(id) => <input id={id} className={`${inputCls} opacity-70`} value={user.email ?? ""} readOnly />}
            </Field>
            <Field label="Teléfono">
              {(id) => (
                <input
                  id={id}
                  type="tel"
                  className={inputCls}
                  value={form.phone}
                  autoComplete="tel"
                  placeholder="+34 600 000 000"
                  onChange={(e) => set("phone", e.target.value)}
                />
              )}
            </Field>
            <Field label="Ciudad">
              {(id) => (
                <input
                  id={id}
                  className={inputCls}
                  value={form.city}
                  autoComplete="address-level2"
                  onChange={(e) => set("city", e.target.value)}
                />
              )}
            </Field>
            <Field label="Tipo de perfil">
              {(id) => (
                <select id={id} className={inputCls} value={form.kind} onChange={(e) => set("kind", e.target.value as ProfileKind)}>
                  {PROFILE_KINDS.map((k) => (
                    <option key={k.id} value={k.id}>
                      {k.label}
                    </option>
                  ))}
                </select>
              )}
            </Field>
            <Field label="Empresa o razón social" hint="Opcional.">
              {(id) => (
                <input
                  id={id}
                  className={inputCls}
                  value={form.company}
                  autoComplete="organization"
                  onChange={(e) => set("company", e.target.value)}
                />
              )}
            </Field>
            <Field label="NIF / CIF" hint="Opcional. Solo para facturación.">
              {(id) => (
                <input id={id} className={inputCls} value={form.taxId} onChange={(e) => set("taxId", e.target.value)} />
              )}
            </Field>
          </div>
          <SaveRow busy={busy} dirty={dirty} notice={notice} />
        </Frame>
      </form>
    </div>
  );
}
