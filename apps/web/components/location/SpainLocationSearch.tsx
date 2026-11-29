"use client";

import type { GeocodeHit } from "@/lib/map/geocode-spain";
import { useSpainGeocodeSuggestions } from "@/lib/hooks/use-spain-geocode-suggestions";
import { useEffect, useRef, useState } from "react";

type Props = {
  value: string;
  onChange: (v: string) => void;
  onPick: (hit: GeocodeHit) => void;
  placeholder?: string;
  className?: string;
  inputClassName?: string;
};

export function SpainLocationSearch({
  value,
  onChange,
  onPick,
  placeholder = "CP (5 dígitos) o barrio — ej. 08940, Sants",
  className = "",
  inputClassName,
}: Props) {
  const { suggestions, loading, error, isCompleteCp } = useSpainGeocodeSuggestions(value);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const boxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (suggestions.length > 0) setOpen(true);
    setActive(0);
  }, [suggestions]);

  useEffect(() => {
    const onDoc = (e: MouseEvent) => {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, []);

  /** Enter resuelve directo si aún no había sugerencias (CP recién escrito, red lenta…). */
  async function resolveAndPick() {
    if (open && suggestions[active]) {
      pick(suggestions[active]);
      return;
    }
    if (suggestions[0]) {
      pick(suggestions[0]);
      return;
    }
    const q = value.trim();
    if (q.length < 2) return;
    try {
      const res = await fetch(`/api/geocode?q=${encodeURIComponent(q)}`, {
        signal: AbortSignal.timeout(12_000),
      });
      if (!res.ok) return;
      const data = (await res.json()) as { results?: GeocodeHit[] };
      const hit = data.results?.[0];
      if (hit) pick(hit);
    } catch {
      /* sin sugerencias */
    }
  }

  function pick(hit: GeocodeHit) {
    setOpen(false);
    onPick(hit);
  }

  const showList = open && suggestions.length > 0;

  return (
    <div ref={boxRef} className={`relative min-w-0 ${className}`}>
      <div className="relative">
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
          aria-hidden
        >
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-3.5-3.5" />
        </svg>
        <input
          value={value}
          onChange={(e) => {
            onChange(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              void resolveAndPick();
            }
            if (e.key === "ArrowDown" && showList) {
              e.preventDefault();
              setActive((a) => Math.min(a + 1, suggestions.length - 1));
            }
            if (e.key === "ArrowUp" && showList) {
              e.preventDefault();
              setActive((a) => Math.max(a - 1, 0));
            }
            if (e.key === "Escape") {
              setOpen(false);
            }
          }}
          inputMode={/^\d*$/.test(value) ? "numeric" : "text"}
          placeholder={placeholder}
          className={inputClassName ?? "w-full rounded-lg py-2.5 pl-9 pr-9 text-sm"}
          aria-autocomplete="list"
        />
        <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[10px] font-semibold uppercase tracking-wider text-ink-muted/70">
          {loading ? "…" : "ES"}
        </span>
      </div>

      {!open && !loading && !error && /^\d+$/.test(value.trim()) && value.trim().length > 0 && value.trim().length < 4 && (
        <p className="mt-1 text-[11px] text-ink-muted">Escribe al menos 4 dígitos del CP</p>
      )}
      {!open && !loading && isCompleteCp && suggestions.length === 0 && !error && (
        <p className="mt-1 text-[11px] text-ink-muted">Pulsa Enter para buscar en este CP</p>
      )}
      {error && <p className="mt-1 text-[11px] font-semibold text-amber">{error}</p>}

      {showList && (
        <ul className="absolute z-40 mt-1.5 max-h-64 w-full overflow-auto rounded-xl border border-line bg-surface p-1 shadow-2xl">
          {suggestions.map((s, idx) => (
            <li key={`${s.lat},${s.lng},${idx}`}>
              <button
                type="button"
                onMouseEnter={() => setActive(idx)}
                onClick={() => pick(s)}
                className={`flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm transition ${
                  idx === active ? "bg-raised text-lime" : "text-ink hover:bg-raised"
                }`}
              >
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  className="h-3.5 w-3.5 shrink-0 opacity-70"
                  aria-hidden
                >
                  <path d="M12 21s7-6.2 7-11a7 7 0 1 0-14 0c0 4.8 7 11 7 11Z" />
                  <circle cx="12" cy="10" r="2.4" />
                </svg>
                <span className="truncate">{s.label}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
