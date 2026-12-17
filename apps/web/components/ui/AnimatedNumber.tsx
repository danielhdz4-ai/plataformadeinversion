"use client";

import { useEffect, useRef, useState } from "react";

/** Cifra que sube desde 0 hasta `value` al entrar en pantalla y se re-anima si cambia. */
export function AnimatedNumber({
  value,
  durationMs = 900,
  format = (n: number) => Math.round(n).toLocaleString("es-ES"),
  className = "",
}: {
  value: number;
  durationMs?: number;
  format?: (n: number) => string;
  className?: string;
}) {
  const [display, setDisplay] = useState(0);
  const ref = useRef<HTMLSpanElement | null>(null);
  const displayRef = useRef(0);
  const seenRef = useRef(false);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    let raf = 0;

    const animate = (from: number, to: number) => {
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        displayRef.current = to;
        setDisplay(to);
        return;
      }
      const t0 = performance.now();
      const tick = (now: number) => {
        const p = Math.min(1, (now - t0) / durationMs);
        const eased = 1 - Math.pow(1 - p, 3);
        const v = from + (to - from) * eased;
        displayRef.current = v;
        setDisplay(v);
        if (p < 1) raf = requestAnimationFrame(tick);
        else {
          displayRef.current = to;
          setDisplay(to);
        }
      };
      raf = requestAnimationFrame(tick);
    };

    // Ya visible: si el dato llega después (value 0 → 351), re-anima desde el valor actual.
    if (seenRef.current) {
      animate(displayRef.current, value);
      return () => cancelAnimationFrame(raf);
    }

    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          seenRef.current = true;
          io.disconnect();
          animate(displayRef.current, value);
        }
      },
      { threshold: 0.25 }
    );
    io.observe(node);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [value, durationMs]);

  return (
    <span ref={ref} className={`tabular-nums ${className}`}>
      {format(display)}
    </span>
  );
}
