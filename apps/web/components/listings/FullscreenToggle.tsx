"use client";

import { useCallback, useEffect, useState } from "react";

/** Botón que alterna la ficha a pantalla completa (Fullscreen API). */
export function FullscreenToggle() {
  const [on, setOn] = useState(false);

  useEffect(() => {
    const sync = () => setOn(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", sync);
    return () => document.removeEventListener("fullscreenchange", sync);
  }, []);

  const toggle = useCallback(async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {
      /* navegador sin permiso: ignorar */
    }
  }, []);

  return (
    <button
      type="button"
      onClick={() => void toggle()}
      aria-label={on ? "Salir de pantalla completa" : "Pantalla completa"}
      title={on ? "Salir de pantalla completa" : "Pantalla completa"}
      className="rounded-lg bg-black/40 px-2.5 py-1.5 text-xs font-semibold text-white backdrop-blur transition hover:bg-black/55"
    >
      <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={2}>
        {on ? (
          <path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" strokeLinecap="round" strokeLinejoin="round" />
        ) : (
          <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" strokeLinecap="round" strokeLinejoin="round" />
        )}
      </svg>
    </button>
  );
}
