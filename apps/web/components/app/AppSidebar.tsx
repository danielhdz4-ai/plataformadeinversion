"use client";

import Link from "next/link";
import { NavIcon } from "@/components/app/NavIcon";
import { BrandLogo, BrandMark } from "@/components/brand/BrandMark";
import { APP_NAV, APP_NAV_FOOTER, APP_NAV_RESOURCES, navItemActive, type AppNavItem } from "@/lib/app-nav";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

const KEY = "radar-sidebar-collapsed";

type AppSidebarProps = {
  mobileOpen?: boolean;
  onMobileClose?: () => void;
};

/**
 * Barra lateral Brasa: iconos + etiquetas, colapsable, activa en lima
 * con barra luminosa y atajos. En &lt;768px solo drawer (controlado desde AppShell).
 */
export function AppSidebar({ mobileOpen = false, onMobileClose }: AppSidebarProps) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    setCollapsed(window.localStorage.getItem(KEY) === "1");
  }, []);

  useEffect(() => {
    if (!mobileOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [mobileOpen]);

  const toggle = () => {
    setCollapsed((prev) => {
      const next = !prev;
      window.localStorage.setItem(KEY, next ? "1" : "0");
      return next;
    });
  };

  const closeMobile = () => onMobileClose?.();

  const inner = (opts: { collapsed: boolean; showCollapseControl: boolean }) => (
  <>
      <div className="flex h-[76px] items-center justify-between gap-2 px-3">
        <Link
          href="/app/inicio"
          className="min-w-0 overflow-hidden"
          aria-label="Radar Inversión — inicio"
          onClick={closeMobile}
        >
          {opts.collapsed ? <BrandMark size={34} /> : <BrandLogo size={40} />}
        </Link>
        {opts.showCollapseControl && !opts.collapsed && (
          <button
            type="button"
            onClick={toggle}
            aria-label="Contraer menú"
            title="Contraer menú"
            className="grid h-7 w-7 shrink-0 place-items-center rounded-lg text-ink-muted transition hover:bg-raised hover:text-ink"
          >
            <Chevron direction="left" />
          </button>
        )}
        {onMobileClose && (
          <button
            type="button"
            onClick={closeMobile}
            aria-label="Cerrar menú"
            className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-ink-muted transition hover:bg-raised hover:text-ink md:hidden"
          >
            <span className="text-xl leading-none" aria-hidden>
              ×
            </span>
          </button>
        )}
      </div>

      {opts.showCollapseControl && opts.collapsed && (
        <button
          type="button"
          onClick={toggle}
          aria-label="Expandir menú"
          title="Expandir menú"
          className="mx-auto mb-2 grid h-7 w-7 place-items-center rounded-lg text-ink-muted transition hover:bg-raised hover:text-ink"
        >
          <Chevron direction="right" />
        </button>
      )}

      <nav className="flex flex-1 flex-col gap-0.5 overflow-y-auto px-2 py-2">
        {!opts.collapsed && (
          <p className="px-2.5 pb-1 text-[9px] font-bold uppercase tracking-[0.22em] text-ink-muted/60">
            Explorar
          </p>
        )}
        {APP_NAV.map((item) => (
          <NavLink
            key={item.href}
            item={item}
            pathname={pathname}
            collapsed={opts.collapsed}
            onNavigate={closeMobile}
          />
        ))}
      </nav>

      <div className="flex flex-col gap-0.5 border-t border-line px-2 py-2">
        {!opts.collapsed && (
          <p className="px-2.5 pb-1 text-[9px] font-bold uppercase tracking-[0.22em] text-ink-muted/60">
            Recursos
          </p>
        )}
        {APP_NAV_RESOURCES.map((item) => (
          <NavLink
            key={item.href}
            item={item}
            pathname={pathname}
            collapsed={opts.collapsed}
            onNavigate={closeMobile}
          />
        ))}
        {APP_NAV_FOOTER.map((item) => (
          <NavLink
            key={item.href}
            item={item}
            pathname={pathname}
            collapsed={opts.collapsed}
            onNavigate={closeMobile}
          />
        ))}
      </div>

      {!opts.collapsed && (
        <div className="m-2 rounded-md border border-line p-3">
          <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-ink-muted/70">
            Datos
          </p>
          <p className="mt-1 text-[11px] leading-snug text-ink-muted">
            Notariado, Catastro e INE · cobertura nacional por CP.
          </p>
        </div>
      )}
  </>
  );

  return (
    <>
      <aside
        className={`app-sidebar relative z-30 hidden shrink-0 flex-col border-r border-line bg-deep transition-[width] duration-300 ease-out md:flex ${
          collapsed ? "w-[68px]" : "w-[232px]"
        }`}
        aria-label="Navegación principal"
      >
        {inner({ collapsed, showCollapseControl: true })}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden" role="dialog" aria-modal="true" aria-label="Menú">
          <button
            type="button"
            className="absolute inset-0 bg-black/55"
            aria-label="Cerrar menú"
            onClick={closeMobile}
          />
          <aside className="relative flex h-full w-[min(280px,88vw)] flex-col border-r border-line bg-deep shadow-xl">
            {inner({ collapsed: false, showCollapseControl: false })}
          </aside>
        </div>
      )}
    </>
  );
}

function NavLink({
  item,
  pathname,
  collapsed,
  onNavigate,
}: {
  item: AppNavItem;
  pathname: string;
  collapsed: boolean;
  onNavigate?: () => void;
}) {
  const active = navItemActive(pathname, item.href);
  return (
    <Link
      href={item.href}
      title={collapsed ? item.label : undefined}
      aria-current={active ? "page" : undefined}
      onClick={() => onNavigate?.()}
      className={`group relative flex items-center gap-3 rounded-sm px-2.5 py-2.5 text-[13px] transition ${
        active ? "bg-lime/10 font-medium text-lime" : "text-ink-muted hover:bg-raised hover:text-ink"
      } ${collapsed ? "justify-center px-0" : ""}`}
    >
      <span
        aria-hidden
        className={`absolute left-0 top-1/2 h-5 w-px -translate-y-1/2 bg-lime transition-opacity ${
          active ? "opacity-100" : "opacity-0"
        }`}
      />
      <NavIcon name={item.icon} className="h-[18px] w-[18px] shrink-0" />
      {!collapsed && <span className="truncate">{item.label}</span>}
    </Link>
  );
}

function Chevron({ direction }: { direction: "left" | "right" }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-4 w-4"
      aria-hidden
    >
      {direction === "left" ? <path d="M15 6l-6 6 6 6" /> : <path d="M9 6l6 6-6 6" />}
    </svg>
  );
}