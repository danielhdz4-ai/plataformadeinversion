"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { BrandLockupHorizontal } from "@/components/brand/BrandLockup";
import { Button } from "@/components/ui/Button";
import { IconClose } from "@/components/ui/icons";
import { MAIN_NAV, VENDER_NAV } from "@/lib/marketing/nav";
import { cn } from "@/lib/ui/cn";
import { useSession } from "@/lib/ui/use-session";

function AuthActions({ stacked = false, onNavigate }: { stacked?: boolean; onNavigate?: () => void }) {
  const { loading, email } = useSession();
  const size = stacked ? "lg" : "sm";
  const wrap = stacked ? "flex flex-col gap-3" : "flex items-center gap-2";
  if (loading) return <div className={wrap} aria-hidden="true" />;
  if (email) {
    return (
      <div className={wrap}>
        <Button href="/app/inicio" size={size} onClick={onNavigate}>
          Ir a mi panel
        </Button>
      </div>
    );
  }
  return (
    <div className={wrap}>
      <Button href="/iniciar-sesion" variant="secondary" size={size} arrow={false} onClick={onNavigate}>
        Iniciar sesión
      </Button>
      <Button href="/registro" size={size} onClick={onNavigate}>
        Empieza gratis
      </Button>
    </div>
  );
}

export function SiteHeader() {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => setOpen(false), [pathname]);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <header className="ds ds-dark fixed inset-x-0 top-0 z-50 !bg-transparent px-3 pt-3 sm:px-6 sm:pt-4">
      <a
        href="#contenido"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[60] focus:rounded-btn focus:bg-lime-300 focus:px-4 focus:py-2 focus:text-lime-ink"
      >
        Saltar al contenido
      </a>
      <div
        className={cn(
          "mx-auto flex h-14 max-w-[1180px] items-center justify-between gap-4 rounded-full border px-4 pl-5 backdrop-blur-xl transition-all duration-300 sm:px-5",
          scrolled
            ? "border-white/12 bg-ink-950/90 shadow-lift"
            : "border-white/8 bg-ink-950/60"
        )}
      >
        <Link href="/" aria-label="Radar Inversión, inicio" className="shrink-0">
          <BrandLockupHorizontal size={30} />
        </Link>

        <nav aria-label="Principal" className="hidden items-center gap-1 lg:flex">
          {MAIN_NAV.map((l) => {
            const active = pathname === l.href || pathname.startsWith(`${l.href}/`);
            return (
              <Link
                key={l.href}
                href={l.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "relative rounded-full px-3.5 py-2 text-sm transition-colors hover:text-white",
                  active ? "text-white" : "text-white/70"
                )}
              >
                {l.label}
                {active ? (
                  <span aria-hidden="true" className="absolute inset-x-3.5 -bottom-0.5 h-px bg-lime-300" />
                ) : null}
              </Link>
            );
          })}
        </nav>

        <div className="hidden items-center gap-3 lg:flex">
          <Link
            href={VENDER_NAV.href}
            className="rounded-full px-3 py-2 text-sm text-white/70 transition hover:text-white"
          >
            {VENDER_NAV.label}
          </Link>
          <AuthActions />
        </div>

        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Abrir menú"
          aria-expanded={open}
          aria-controls="menu-movil"
          className="grid size-10 place-items-center rounded-full border border-white/15 text-white lg:hidden"
        >
          <span className="flex w-4 flex-col gap-[5px]" aria-hidden="true">
            <span className="h-px bg-current" />
            <span className="h-px bg-current" />
          </span>
        </button>
      </div>

      {open ? (
        <div
          id="menu-movil"
          role="dialog"
          aria-modal="true"
          aria-label="Menú"
          className="fixed inset-0 z-[70] flex animate-fade-in flex-col bg-ink-950 px-6 pb-8 pt-5 text-white"
        >
          <div className="flex items-center justify-between">
            <BrandLockupHorizontal size={30} />
            <button
              ref={closeRef}
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Cerrar menú"
              className="grid size-10 place-items-center rounded-full border border-white/15"
            >
              <IconClose size={20} />
            </button>
          </div>
          <nav aria-label="Móvil" className="mt-10 flex flex-1 flex-col">
            {MAIN_NAV.map((l, i) => (
              <Link
                key={l.href}
                href={l.href}
                onClick={() => setOpen(false)}
                className="flex items-baseline gap-4 border-b border-white/8 py-4 font-heading text-3xl font-light"
              >
                <span className="tnum text-xs text-white/40">0{i + 1}</span>
                {l.label}
              </Link>
            ))}
            <Link
              href="/faq"
              onClick={() => setOpen(false)}
              className="py-4 text-sm text-white/60 underline underline-offset-4"
            >
              Preguntas frecuentes
            </Link>
          </nav>
          <AuthActions stacked onNavigate={() => setOpen(false)} />
        </div>
      ) : null}
    </header>
  );
}
