"use client";

import { useState } from "react";
import { Field, Frame, SaveRow, Toggle, inputCls, type Notice } from "@/components/settings/ui";
import { DEFAULT_PREFS, type Prefs, type SortPref, type ViewPref } from "@/lib/profile";
import { createClient } from "@/lib/supabase/client";

export const SORT_OPTIONS: { id: SortPref; label: string }[] = [
  { id: "score_desc", label: "Mayor score" },
  { id: "discount_desc", label: "Mayor descuento" },
  { id: "roi_desc", label: "Mayor rentabilidad" },
  { id: "newest", label: "Más recientes" },
  { id: "price_sqm_asc", label: "Menor precio por m²" },
  { id: "price_asc", label: "Precio ascendente" },
  { id: "price_desc", label: "Precio descendente" },
  { id: "sqm_desc", label: "Más metros cuadrados" },
];

export function PreferencesSection({ prefs, mode }: { prefs: Prefs; mode: "plataforma" | "notificaciones" }) {
  const [form, setForm] = useState<Prefs>(prefs);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<Notice>(null);
  const set = <K extends keyof Prefs>(k: K, v: Prefs[K]) => setForm((f) => ({ ...f, [k]: v }));
  const dirty = JSON.stringify(form) !== JSON.stringify(prefs);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setNotice(null);
    const { error } = await createClient().auth.updateUser({ data: { prefs: form } });
    setBusy(false);
    setNotice(
      error
        ? { tone: "error", text: "No se pudieron guardar las preferencias." }
        : { tone: "ok", text: "Preferencias guardadas. Se aplican la próxima vez que abras Oportunidades." }
    );
  }

  if (mode === "notificaciones") {
    return (
      <form onSubmit={save}>
        <Frame
          title="Avisos por correo"
          description="Elige qué quieres recibir. Puedes cambiarlo cuando quieras."
        >
          <Toggle
            checked={form.notifyOpportunities}
            onChange={(v) => set("notifyOpportunities", v)}
            label="Nuevas oportunidades en mis alertas"
            description="Te avisamos cuando aparezca un inmueble que cumpla los criterios de tus alertas."
          />
          <Toggle
            checked={form.notifyProduct}
            onChange={(v) => set("notifyProduct", v)}
            label="Novedades de la plataforma"
            description="Nuevas funciones, mejoras de datos y guías. Sin spam."
          />
          <SaveRow busy={busy} dirty={dirty} notice={notice} />
        </Frame>
      </form>
    );
  }

  return (
    <form onSubmit={save} className="space-y-10">
      <Frame title="Vista de Oportunidades" description="Cómo quieres encontrarte el escaparate al entrar.">
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Vista por defecto">
            {(id) => (
              <select id={id} className={inputCls} value={form.defaultView} onChange={(e) => set("defaultView", e.target.value as ViewPref)}>
                <option value="grid">Cuadrícula</option>
                <option value="list">Listado</option>
                <option value="map">Mapa</option>
              </select>
            )}
          </Field>
          <Field label="Orden por defecto">
            {(id) => (
              <select id={id} className={inputCls} value={form.defaultSort} onChange={(e) => set("defaultSort", e.target.value as SortPref)}>
                {SORT_OPTIONS.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.label}
                  </option>
                ))}
              </select>
            )}
          </Field>
        </div>
      </Frame>

      <Frame title="Filtros de partida" description="Se aplican al abrir Oportunidades. Siempre puedes cambiarlos allí.">
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Rentabilidad bruta mínima (%)">
            {(id) => (
              <input id={id} type="number" min={0} max={30} step={0.5} className={inputCls} value={form.minRoi} onChange={(e) => set("minRoi", Math.max(0, Number(e.target.value) || 0))} />
            )}
          </Field>
          <Field label="Descuento mínimo sobre valoración (%)">
            {(id) => (
              <input id={id} type="number" min={0} max={60} step={1} className={inputCls} value={form.minDiscount} onChange={(e) => set("minDiscount", Math.max(0, Number(e.target.value) || 0))} />
            )}
          </Field>
          <Field label="Precio máximo (€)" hint="2.000.000 = sin tope.">
            {(id) => (
              <input id={id} type="number" min={20000} step={5000} className={inputCls} value={form.maxPrice} onChange={(e) => set("maxPrice", Number(e.target.value) || DEFAULT_PREFS.maxPrice)} />
            )}
          </Field>
          <Field label="Antigüedad máxima del anuncio">
            {(id) => (
              <select id={id} className={inputCls} value={form.maxAgeDays} onChange={(e) => set("maxAgeDays", Number(e.target.value))}>
                <option value={7}>7 días</option>
                <option value={14}>14 días</option>
                <option value={30}>30 días</option>
                <option value={90}>90 días</option>
                <option value={0}>Sin límite</option>
              </select>
            )}
          </Field>
        </div>
        <SaveRow busy={busy} dirty={dirty} notice={notice} />
        <button type="button" onClick={() => setForm(DEFAULT_PREFS)} className="mt-3 text-[12px] text-ink-muted underline hover:text-ink">
          Restablecer valores originales
        </button>
      </Frame>
    </form>
  );
}
