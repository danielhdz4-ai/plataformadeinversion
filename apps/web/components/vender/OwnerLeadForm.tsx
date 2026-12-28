"use client";

import Link from "next/link";
import { useCallback, useEffect, useId, useState } from "react";
import type { AssetTypeId } from "@/content/vender";
import { ASSET_TYPES } from "@/content/vender";
import { VALUATION_NOTICE } from "@/lib/legal-config";
import { AssetPictogram } from "./AssetPictogram";
import { leadFormUi } from "./lead-form-ui";

const STORAGE_KEY = "ri-owner-lead-v1";

type FormState = {
  step: number;
  assetType: AssetTypeId | "";
  municipality: string;
  postalCode: string;
  neighborhood: string;
  surfaceM2: string;
  condition: string;
  occupancy: string;
  expectedPrice: string;
  urgency: string;
  name: string;
  email: string;
  phone: string;
  description: string;
  cadastralRef: string;
  consentPrivacy: boolean;
  consentTeaser: boolean;
  website: string;
};

const DEFAULT: FormState = {
  step: 1,
  assetType: "",
  municipality: "",
  postalCode: "",
  neighborhood: "",
  surfaceM2: "",
  condition: "",
  occupancy: "",
  expectedPrice: "",
  urgency: "flexible",
  name: "",
  email: "",
  phone: "",
  description: "",
  cadastralRef: "",
  consentPrivacy: false,
  consentTeaser: false,
  website: "",
};

function emit(event: string, detail?: Record<string, string | number>) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent("ri-analytics", { detail: { event, ...detail } }));
}

export function OwnerLeadForm({
  sourcePage,
  defaultAsset,
  defaultMunicipality,
}: {
  sourcePage: string;
  defaultAsset?: AssetTypeId;
  defaultMunicipality?: string;
}) {
  const formId = useId();
  const [state, setState] = useState<FormState>({
    ...DEFAULT,
    assetType: defaultAsset ?? "",
    municipality: defaultMunicipality ?? "",
  });
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<FormState>;
        setState((s) => ({ ...s, ...parsed, website: "" }));
      }
    } catch {
      /* ignore */
    }
    emit("owner_form_start");
  }, []);

  useEffect(() => {
    const { website: _w, ...save } = state;
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(save));
    } catch {
      /* ignore */
    }
  }, [state]);

  const set = useCallback((patch: Partial<FormState>) => setState((s) => ({ ...s, ...patch })), []);

  const totalSteps = 4;
  const progress = (state.step / totalSteps) * 100;

  async function submit() {
    setError(null);
    if (!state.consentPrivacy) {
      setError("Debes aceptar la política de privacidad.");
      return;
    }
    setBusy(true);
    try {
      const res = await fetch("/api/leads/owner", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          assetType: state.assetType,
          municipality: state.municipality,
          postalCode: state.postalCode,
          neighborhood: state.neighborhood || undefined,
          surfaceM2: state.surfaceM2 ? Number(state.surfaceM2) : undefined,
          condition: state.condition,
          occupancy: state.occupancy,
          expectedPrice: state.expectedPrice ? Number(state.expectedPrice) : undefined,
          urgency: state.urgency,
          name: state.name,
          email: state.email,
          phone: state.phone || undefined,
          description: state.description,
          cadastralRef: state.cadastralRef || undefined,
          consentPrivacy: state.consentPrivacy,
          consentTeaser: state.consentTeaser,
          sourcePage,
          website: state.website,
        }),
      });
      const body = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(body.error ?? "No se pudo enviar. Inténtalo más tarde.");
        return;
      }
      sessionStorage.removeItem(STORAGE_KEY);
      setDone(true);
      emit("owner_form_submit", { assetType: state.assetType || "unknown" });
    } catch {
      setError("Error de red. Comprueba tu conexión.");
    } finally {
      setBusy(false);
    }
  }

  function next() {
    if (state.step === 1 && !state.assetType) {
      setError("Elige un tipo de activo.");
      return;
    }
    if (state.step === 2) {
      const m2 = Number(state.surfaceM2);
      if (!state.municipality.trim() || !state.surfaceM2.trim() || !Number.isFinite(m2) || m2 <= 0) {
        setError("Indica municipio y superficie aproximada (m²) válida.");
        return;
      }
    }
    if (state.step === 3 && !state.occupancy) {
      setError("Indica la situación del inmueble.");
      return;
    }
    if (state.step === 4 && (!state.name.trim() || !state.email.trim())) {
      setError("Nombre y correo son obligatorios.");
      return;
    }
    setError(null);
    if (state.step < totalSteps) {
      const step = state.step + 1;
      set({ step });
      emit("owner_form_step", { step });
    } else void submit();
  }

  if (done) {
    return (
      <div className={`${leadFormUi.card} text-center`}>
        <p className="font-heading text-xl text-[var(--ds-fg)]">Hemos recibido tu solicitud</p>
        <p className="mt-3 text-sm text-[var(--ds-mute)]">
          Te hemos enviado un correo de confirmación a <strong className="text-[var(--ds-fg)]">{state.email}</strong>. Cuando
          revisemos la información te escribiremos de nuevo.
        </p>
      </div>
    );
  }

  return (
    <form
      id={formId}
      className={leadFormUi.card}
      onSubmit={(e) => {
        e.preventDefault();
        next();
      }}
    >
      <p className={`text-center text-[11px] font-medium uppercase tracking-widest ${leadFormUi.muted}`}>{VALUATION_NOTICE}</p>
      <div className={`mt-4 ${leadFormUi.progressTrack}`}>
        <div className="h-px bg-lime-300 transition-all" style={{ width: `${progress}%` }} aria-hidden />
      </div>
      <p className={`mt-2 text-right text-[11px] ${leadFormUi.muted}`} aria-live="polite">
        Paso {state.step} de {totalSteps}
      </p>

      {state.step === 1 && (
        <fieldset className="mt-6">
          <legend className="font-heading text-lg text-[var(--ds-fg)]">Tipo de activo</legend>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {ASSET_TYPES.map((a) => (
              <label
                key={a.id}
                className={`${leadFormUi.option} ${
                  state.assetType === a.id ? leadFormUi.optionOn : leadFormUi.optionOff
                }`}
              >
                <input
                  type="radio"
                  name="assetType"
                  className="sr-only"
                  checked={state.assetType === a.id}
                  onChange={() => set({ assetType: a.id })}
                />
                <AssetPictogram id={a.id} className="shrink-0 text-[var(--ds-fg)]" size={40} />
                <span className="text-sm font-medium text-[var(--ds-fg)]">
                  {a.h1.replace(/^Vende tu /, "").replace(/^Vende /, "")}
                </span>
              </label>
            ))}
          </div>
        </fieldset>
      )}

      {state.step === 2 && (
        <div className="mt-6 space-y-4">
          <label className={leadFormUi.label}>
            Municipio <span className="text-[var(--ds-accent-line)]">*</span>
            <input
              className={leadFormUi.control}
              value={state.municipality}
              onChange={(e) => set({ municipality: e.target.value })}
              autoComplete="address-level2"
            />
          </label>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className={leadFormUi.label}>
              Código postal
              <input className={leadFormUi.control} value={state.postalCode} onChange={(e) => set({ postalCode: e.target.value })} />
            </label>
            <label className={leadFormUi.label}>
              Superficie aproximada (m²) <span className="text-[var(--ds-accent-line)]">*</span>
              <input
                className={leadFormUi.control}
                inputMode="numeric"
                value={state.surfaceM2}
                onChange={(e) => set({ surfaceM2: e.target.value })}
              />
            </label>
          </div>
          <label className={leadFormUi.label}>
            Barrio (opcional)
            <input className={leadFormUi.control} value={state.neighborhood} onChange={(e) => set({ neighborhood: e.target.value })} />
          </label>
          <label className={leadFormUi.label}>
            Estado del inmueble
            <input
              className={leadFormUi.control}
              placeholder="Ej. a reformar, buen estado, nave en uso…"
              value={state.condition}
              onChange={(e) => set({ condition: e.target.value })}
            />
          </label>
        </div>
      )}

      {state.step === 3 && (
        <div className="mt-6 space-y-4">
          <label className={leadFormUi.label}>
            Situación <span className="text-[var(--ds-accent-line)]">*</span>
            <select className={leadFormUi.control} value={state.occupancy} onChange={(e) => set({ occupancy: e.target.value })}>
              <option value="">Selecciona…</option>
              <option value="libre">Libre</option>
              <option value="alquilado">Alquilado con contrato</option>
              <option value="uso-propio">Uso propio</option>
              <option value="otro">Otra situación</option>
            </select>
          </label>
          <label className={leadFormUi.label}>
            Expectativa de precio (€, opcional)
            <input
              className={leadFormUi.control}
              inputMode="numeric"
              value={state.expectedPrice}
              onChange={(e) => set({ expectedPrice: e.target.value })}
            />
          </label>
          <label className={leadFormUi.label}>
            Urgencia
            <select className={leadFormUi.control} value={state.urgency} onChange={(e) => set({ urgency: e.target.value })}>
              <option value="flexible">Flexible</option>
              <option value="3-meses">En los próximos 3 meses</option>
              <option value="6-meses">En 6 meses o más</option>
            </select>
          </label>
        </div>
      )}

      {state.step === 4 && (
        <div className="mt-6 space-y-4">
          <label className={leadFormUi.label}>
            Nombre <span className="text-[var(--ds-accent-line)]">*</span>
            <input className={leadFormUi.control} autoComplete="name" value={state.name} onChange={(e) => set({ name: e.target.value })} />
          </label>
          <label className={leadFormUi.label}>
            Correo <span className="text-[var(--ds-accent-line)]">*</span>
            <input
              className={leadFormUi.control}
              type="email"
              autoComplete="email"
              value={state.email}
              onChange={(e) => set({ email: e.target.value })}
            />
          </label>
          <label className={leadFormUi.label}>
            Teléfono (opcional)
            <input className={leadFormUi.control} type="tel" autoComplete="tel" value={state.phone} onChange={(e) => set({ phone: e.target.value })} />
          </label>
          <label className={leadFormUi.label}>
            Descripción
            <textarea
              className={`${leadFormUi.control} min-h-[100px]`}
              value={state.description}
              onChange={(e) => set({ description: e.target.value })}
            />
          </label>
          <label className={leadFormUi.label}>
            Referencia catastral (opcional)
            <input className={leadFormUi.control} value={state.cadastralRef} onChange={(e) => set({ cadastralRef: e.target.value })} />
          </label>
          <label className={`flex gap-3 ${leadFormUi.label}`}>
            <input type="checkbox" checked={state.consentPrivacy} onChange={(e) => set({ consentPrivacy: e.target.checked })} />
            <span>
              Acepto la{" "}
              <Link href="/legal/privacidad" className="underline">
                política de privacidad
              </Link>{" "}
              (obligatorio).
            </span>
          </label>
          <label className={`flex gap-3 ${leadFormUi.label}`}>
            <input type="checkbox" checked={state.consentTeaser} onChange={(e) => set({ consentTeaser: e.target.checked })} />
            <span>Autorizo presentar una ficha anonimizada a inversores patrimoniales (opcional).</span>
          </label>
        </div>
      )}

      <input
        type="text"
        name="website"
        tabIndex={-1}
        autoComplete="off"
        className="absolute left-[-9999px] opacity-0"
        value={state.website}
        onChange={(e) => set({ website: e.target.value })}
        aria-hidden
      />

      {error && (
        <p className="mt-4 text-sm text-[var(--ds-negative)]" role="alert">
          {error}
        </p>
      )}

      <div className="mt-8 flex flex-wrap gap-3">
        {state.step > 1 && (
          <button type="button" className="btn btn-ghost" onClick={() => set({ step: state.step - 1 })} disabled={busy}>
            Atrás
          </button>
        )}
        <button type="submit" className="btn btn-primary" disabled={busy}>
          {busy ? "Enviando…" : state.step === totalSteps ? "Enviar solicitud" : "Continuar"}
        </button>
      </div>
    </form>
  );
}