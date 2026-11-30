"use client";

import type { ReactNode } from "react";
import { useId } from "react";

/** Módulo enmarcado con leyenda sobre el borde, igual que en la web pública. */
export function Frame({
  title,
  description,
  children,
  accent,
}: {
  title: string;
  description?: ReactNode;
  children: ReactNode;
  accent?: boolean;
}) {
  const id = useId();
  return (
    <section aria-labelledby={id} className={`frame ${accent ? "frame-accent" : ""}`}>
      <h2 id={id} className="frame-legend">
        {title}
      </h2>
      {description && <p className="-mt-2 mb-5 max-w-2xl text-[13px] leading-relaxed text-ink-muted">{description}</p>}
      {children}
    </section>
  );
}

export function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: ReactNode;
  children: (id: string) => ReactNode;
}) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="eyebrow mb-1.5 block">
        {label}
      </label>
      {children(id)}
      {hint && <p className="mt-1.5 text-[11px] text-ink-muted">{hint}</p>}
    </div>
  );
}

export const inputCls = "w-full px-3.5 py-2.5 text-sm";

export function Toggle({
  checked,
  onChange,
  label,
  description,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
  description?: string;
}) {
  return (
    <label className="flex cursor-pointer items-start justify-between gap-6 border-b border-line py-4 last:border-0">
      <span>
        <span className="block text-sm text-ink">{label}</span>
        {description && <span className="mt-0.5 block text-[12px] text-ink-muted">{description}</span>}
      </span>
      <span className="relative mt-0.5 inline-flex shrink-0">
        <input
          type="checkbox"
          role="switch"
          checked={checked}
          onChange={(e) => onChange(e.target.checked)}
          className="peer sr-only"
        />
        <span className="h-5 w-9 rounded-full border border-line bg-raised transition peer-checked:border-lime peer-checked:bg-lime peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-lime" />
        <span className="pointer-events-none absolute left-0.5 top-0.5 h-4 w-4 rounded-full bg-ink-muted transition peer-checked:translate-x-4 peer-checked:bg-lime-ink" />
      </span>
    </label>
  );
}

export type Notice = { tone: "ok" | "error"; text: string } | null;

export function NoticeBar({ notice }: { notice: Notice }) {
  if (!notice) return null;
  return (
    <p
      role={notice.tone === "error" ? "alert" : "status"}
      className={`rounded-sm border px-3.5 py-2.5 text-[13px] ${
        notice.tone === "error" ? "border-clay/50 text-clay" : "border-lime/50 text-lime"
      }`}
    >
      {notice.text}
    </p>
  );
}

export function SaveRow({
  busy,
  dirty = true,
  label = "Guardar cambios",
  notice,
}: {
  busy: boolean;
  dirty?: boolean;
  label?: string;
  notice: Notice;
}) {
  return (
    <div className="mt-6 flex flex-wrap items-center gap-4">
      <button type="submit" disabled={busy || !dirty} className="btn btn-primary">
        {busy ? "Guardando…" : label}
      </button>
      <NoticeBar notice={notice} />
    </div>
  );
}
