"use client";

import { useEffect, useRef, useState } from "react";
import type { ListingSort } from "@/components/filters/ListingFiltersPanel";
import { addSavedView, loadSavedViews, removeSavedView, type SavedView } from "@/lib/filters/saved-views";
import type { ScanRunFilters } from "@/lib/scan/bedroom-filter";

type ViewMode = "grid" | "list" | "map";

/** Vistas guardadas: combinaciones de filtros, orden y vista que el usuario reutiliza. */
export function SavedViewsMenu({
  filters,
  sort,
  viewMode,
  onApply,
}: {
  filters: ScanRunFilters;
  sort: ListingSort;
  viewMode: ViewMode;
  onApply: (v: SavedView) => void;
}) {
  const [open, setOpen] = useState(false);
  const [views, setViews] = useState<SavedView[]>([]);
  const [name, setName] = useState("");
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setViews(loadSavedViews());
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  function save(e: React.FormEvent) {
    e.preventDefault();
    const n = name.trim();
    if (!n) return;
    setViews(addSavedView({ name: n, filters, sort, view: viewMode }));
    setName("");
  }

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="dialog"
        aria-expanded={open}
        className="rounded-sm border border-line px-3 py-1.5 text-[11px] font-medium text-ink transition hover:border-ink/50"
      >
        Mis vistas{views.length ? ` (${views.length})` : ""}
      </button>
      {open && (
        <div role="dialog" aria-label="Vistas guardadas" className="absolute right-0 z-50 mt-2 w-72 rounded-md border border-line bg-surface p-3 shadow-2xl">
          <form onSubmit={save} className="flex gap-2">
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Nombre de la vista actual"
              aria-label="Nombre de la vista"
              maxLength={40}
              className="min-w-0 flex-1 px-2.5 py-1.5 text-xs"
            />
            <button type="submit" disabled={!name.trim()} className="btn btn-primary px-3 py-1.5 text-xs">
              Guardar
            </button>
          </form>
          <ul className="mt-3 max-h-64 divide-y divide-line overflow-y-auto">
            {views.length === 0 && (
              <li className="py-3 text-[12px] text-ink-muted">
                Aún no tienes vistas. Ajusta los filtros, ponle nombre y guárdala para volver a ella en un clic.
              </li>
            )}
            {views.map((v) => (
              <li key={v.id} className="flex items-center justify-between gap-2 py-2">
                <button
                  type="button"
                  onClick={() => {
                    onApply(v);
                    setOpen(false);
                  }}
                  className="min-w-0 flex-1 truncate text-left text-[13px] text-ink hover:text-lime"
                >
                  {v.name}
                </button>
                <button
                  type="button"
                  aria-label={`Eliminar la vista ${v.name}`}
                  onClick={() => setViews(removeSavedView(v.id))}
                  className="px-1 text-ink-muted hover:text-clay"
                >
                  ×
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
