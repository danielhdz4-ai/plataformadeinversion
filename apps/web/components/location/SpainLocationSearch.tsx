"use client";

import type { GeocodeHit } from "@/lib/map/geocode-spain";
import { cpFromGeocodeLabel, extractPostalFromQuery } from "@/lib/map/geocode-spain";
import { useSpainGeocodeSuggestions } from "@/lib/hooks/use-spain-geocode-suggestions";
import { useEffect, useRef } from "react";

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
  const lastAutoCp = useRef<string | null>(null);

  useEffect(() => {
    const parsed = extractPostalFromQuery(value.trim());
    if (!parsed || suggestions.length === 0) return;
    const { postal: cp } = parsed;
    if (cp.length !== 5) return;
    if (lastAutoCp.current === cp) return;
    const exact =
      suggestions.find((s) => cpFromGeocodeLabel(s.label) === cp) ??
      suggestions.find((s) => s.label.includes(`CP ${cp}`));
    if (!exact) return;
    lastAutoCp.current = cp;
    onPick(exact);
  }, [suggestions, value, onPick]);

  /** Enter resuelve directo si aún no había sugerencias (CP recién escrito, red lenta…). */
  async function resolveAndPick() {
    const q = value.trim();
    const parsed = extractPostalFromQuery(q);
    if (parsed?.postal.length === 5 && suggestions.length) {
      const exact =
        suggestions.find((s) => cpFromGeocodeLabel(s.label) === parsed.postal) ??
        suggestions.find((s) => s.label.includes(`CP ${parsed.postal}`));
      if (exact) {
        onPick(exact);
        return;
      }
    }
    if (suggestions[0]) {
      onPick(suggestions[0]);
      return;
    }
    if (q.length < 2) return;
    try {
      const res = await fetch(`/api/geocode?q=${encodeURIComponent(q)}`, {
        signal: AbortSignal.timeout(12_000),
      });
      if (!res.ok) return;
      const data = (await res.json()) as { results?: GeocodeHit[] };
      const hit = data.results?.[0];
      if (hit) onPick(hit);
    } catch {
      /* sin sugerencias */
    }
  }

  return (
    <div className={`relative ${className}`}>
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            void resolveAndPick();
          }
          if (e.key === "Escape") onChange(value.trim());
        }}
        inputMode={/^\d*$/.test(value) ? "numeric" : "text"}
        placeholder={placeholder}
        className={
          inputClassName ??
          "w-full rounded-lg border border-line px-3 py-2.5 text-sm outline-none focus:border-line focus:ring-2 focus:ring-lime/30/5"
        }
        aria-autocomplete="list"
      />
      {loading && (
        <p className="mt-1 text-[11px] text-ink-muted">Buscando…</p>
      )}
      {!loading && /^\d+$/.test(value.trim()) && value.trim().length > 0 && value.trim().length < 4 && (
        <p className="mt-1 text-[11px] text-ink-muted">Escribe al menos 4 dígitos del CP</p>
      )}
      {!loading && isCompleteCp && suggestions.length === 0 && !error && (
        <p className="mt-1 text-[11px] text-ink-muted">Resolviendo CP… pulsa Enter</p>
      )}
      {error && <p className="mt-1 text-[11px] text-lime-800">{error}</p>}
      {suggestions.length > 0 && (
        <ul className="absolute z-20 mt-1 max-h-52 w-full overflow-auto rounded-lg border bg-surface shadow-lg">
          {suggestions.map((s, idx) => (
            <li key={`${s.lat},${s.lng},${idx}`}>
              <button
                type="button"
                onClick={() => onPick(s)}
                className="w-full px-3 py-2 text-left text-sm hover:bg-raised"
              >
                {s.label}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
