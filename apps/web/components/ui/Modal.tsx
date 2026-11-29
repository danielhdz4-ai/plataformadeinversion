"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { cn } from "@/lib/ui/cn";
import { IconClose } from "./icons";

const FOCUSABLE =
  'a[href],button:not([disabled]),textarea:not([disabled]),input:not([disabled]),select:not([disabled]),[tabindex]:not([tabindex="-1"])';

/**
 * Diálogo accesible: portal, focus trap, cierre con Esc y clic en el fondo,
 * bloqueo de scroll y restauración del foco. Entrada escala + fade (200 ms).
 */
export function Modal({
  open,
  onClose,
  title,
  children,
  className,
  tone = "dark",
  hideTitle = false,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  className?: string;
  tone?: "dark" | "light";
  hideTitle?: boolean;
}) {
  const panelRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open) return;
    const previouslyFocused = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const panel = panelRef.current;
    const focusables = () =>
      panel ? Array.from(panel.querySelectorAll<HTMLElement>(FOCUSABLE)) : [];
    (focusables()[0] ?? panel)?.focus();

    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.stopPropagation();
        onCloseRef.current();
        return;
      }
      if (e.key !== "Tab" || !panel) return;
      const items = focusables();
      if (items.length === 0) {
        e.preventDefault();
        panel.focus();
        return;
      }
      const first = items[0];
      const last = items[items.length - 1];
      const active = document.activeElement;
      if (e.shiftKey && (active === first || active === panel)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && active === last) {
        e.preventDefault();
        first.focus();
      }
    }

    document.addEventListener("keydown", onKeyDown, true);
    return () => {
      document.removeEventListener("keydown", onKeyDown, true);
      document.body.style.overflow = previousOverflow;
      previouslyFocused?.focus?.();
    };
  }, [open]);

  if (!open || typeof document === "undefined") return null;

  return createPortal(
    <div
      className={cn(
        "ds fixed inset-0 z-[100] flex items-end justify-center p-0 sm:items-center sm:p-6",
        tone === "dark" ? "ds-dark" : "ds-light"
      )}
      style={{ background: "transparent" }}
    >
      <div
        aria-hidden="true"
        onClick={onClose}
        className="ds-modal-backdrop absolute inset-0 animate-fade-in bg-black/70"
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className={cn(
          "ds-modal-panel relative max-h-[92vh] w-full max-w-3xl animate-modal-in overflow-y-auto rounded-t-tile border border-[var(--ds-line-strong)] bg-[var(--ds-surface)] text-[var(--ds-fg)] shadow-lift outline-none sm:rounded-tile",
          className
        )}
      >
        <div className="flex items-center justify-between gap-4 px-5 pt-4 sm:px-6">
          <h2
            id={titleId}
            className={cn(
              "font-heading text-title font-medium",
              hideTitle && "sr-only"
            )}
          >
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="ml-auto grid size-9 place-items-center rounded-btn text-[var(--ds-fg)] hover:bg-[var(--ds-fg)]/8"
          >
            <IconClose size={20} />
          </button>
        </div>
        <div className="px-5 pb-6 pt-2 sm:px-6">{children}</div>
      </div>
    </div>,
    document.body
  );
}
