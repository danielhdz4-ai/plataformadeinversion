"use client";

import { useCallback, useEffect, useState } from "react";

export type Theme = "dark" | "light";

const KEY = "brasa-theme";

/**
 * La plataforma es negra por diseño. El tema queda fijado en `dark`;
 * se conserva el tipo y el toggle (no-op) para no romper el shell.
 */
function apply() {
  const root = document.documentElement;
  root.classList.remove("light");
  root.classList.add("dark");
  root.style.colorScheme = "dark";
  try {
    window.localStorage.setItem(KEY, "dark");
  } catch {
    /* almacenamiento no disponible */
  }
}

/** Script inline para aplicar el tema antes del primer paint (evita flash). */
export const THEME_INIT_SCRIPT = `(function(){try{var r=document.documentElement;r.classList.remove("light");r.classList.add("dark");r.style.colorScheme="dark";try{localStorage.setItem("${KEY}","dark")}catch(e){}}catch(e){}})();`;

export function useTheme() {
  const [theme, setThemeState] = useState<Theme>("dark");

  useEffect(() => {
    apply();
    setThemeState("dark");
  }, []);

  const toggle = useCallback(() => {
    apply();
    setThemeState("dark");
  }, []);

  return {
    theme,
    setTheme: (_t: Theme) => {
      apply();
      setThemeState("dark");
    },
    toggle,
  };
}
