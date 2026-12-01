"use client";

import { useId, useState, type InputHTMLAttributes, type ReactNode } from "react";
import { cn } from "@/lib/ui/cn";

export function Field({
  label,
  hint,
  type = "text",
  className,
  ...rest
}: { label: string; hint?: string } & InputHTMLAttributes<HTMLInputElement>) {
  const id = useId();
  const [show, setShow] = useState(false);
  const isPassword = type === "password";
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-2 block text-sm font-medium">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          type={isPassword && show ? "text" : type}
          aria-describedby={hint ? `${id}-hint` : undefined}
          className={cn("h-12 w-full px-4 text-base", isPassword && "pr-24")}
          {...rest}
        />
        {isPassword ? (
          <button
            type="button"
            onClick={() => setShow((s) => !s)}
            aria-pressed={show}
            className="absolute inset-y-0 right-3 text-xs text-[var(--ds-mute)] underline underline-offset-4 hover:text-[var(--ds-fg)]"
          >
            {show ? "Ocultar" : "Mostrar"}
          </button>
        ) : null}
      </div>
      {hint ? (
        <p id={`${id}-hint`} className="mt-2 text-xs text-[var(--ds-mute)]">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

export function FormMessage({ kind, children }: { kind: "error" | "ok"; children: ReactNode }) {
  return (
    <p
      role={kind === "error" ? "alert" : "status"}
      className={cn(
        "rounded-tile border px-4 py-3 text-sm",
        kind === "error"
          ? "border-[var(--ds-negative)] text-[var(--ds-negative)]"
          : "border-[var(--ds-line-strong)] text-[var(--ds-fg)]"
      )}
    >
      {children}
    </p>
  );
}

export function Divider({ children }: { children: ReactNode }) {
  return (
    <div className="my-6 flex items-center gap-4 text-xs text-[var(--ds-mute)]" role="separator">
      <span className="h-px flex-1 bg-[var(--ds-line-strong)]" />
      {children}
      <span className="h-px flex-1 bg-[var(--ds-line-strong)]" />
    </div>
  );
}
