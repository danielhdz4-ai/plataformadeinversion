"use client";

import Link from "next/link";
import { NavIcon } from "@/components/app/NavIcon";
import { BrandLogo, BrandMark } from "@/components/brand/BrandMark";
import { ADMIN_NAV, adminNavActive } from "@/lib/admin/admin-nav";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

const KEY = "radar-admin-sidebar-collapsed";

export function AdminSidebar() {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    setCollapsed(window.localStorage.getItem(KEY) === "1");
  }, []);

  const toggle = () => {
    setCollapsed((prev) => {
      const next = !prev;
      window.localStorage.setItem(KEY, next ? "1" : "0");
      return next;
    });
  };

  return (
    <aside
      className={`app-sidebar relative z-30 flex shrink-0 flex-col border-r border-line bg-deep transition-[width] duration-300 ease-out ${
        collapsed ? "w-[68px]" : "w-[232px]"
      }`}
      aria-label="Administración"
    >
      <div className="flex h-[76px] items-center justify-between gap-2 px-3">
        <Link href="/admin" className="min-w-0 overflow-hidden" aria-label="Radar Inversión — administración">
          {collapsed ? <BrandMark size={34} /> : <BrandLogo size={40} />}
        </Link>
        {!collapsed && (
          <button
            type="button"
            onClick={toggle}
            aria-label="Contraer menú"
            className="grid h-7 w-7 shrink-0 place-items-center rounded-lg text-ink-muted transition hover:bg-raised hover:text-ink"
          >
            ‹
          </button>
        )}
      </div>

      {!collapsed && (
        <p className="mx-3 mb-2 rounded-md border border-lime/30 bg-lime/10 px-2 py-1.5 text-center text-[10px] font-bold uppercase tracking-[0.18em] text-lime">
          Consola admin
        </p>
      )}

      <nav className="flex flex-1 flex-col gap-0.5 overflow-y-auto px-2 py-2">
        {ADMIN_NAV.map((item) => {
          const active = adminNavActive(pathname, item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              title={collapsed ? item.label : undefined}
              aria-current={active ? "page" : undefined}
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
        })}
      </nav>

      <div className="border-t border-line px-2 py-3">
        <Link
          href="/app/inicio"
          className={`flex items-center gap-2 rounded-sm px-2.5 py-2 text-[12px] text-ink-muted transition hover:bg-raised hover:text-ink ${
            collapsed ? "justify-center" : ""
          }`}
          title="Volver a la plataforma de inversión"
        >
          {!collapsed && <span>← Plataforma inversor</span>}
          {collapsed && <span aria-hidden>←</span>}
        </Link>
      </div>
    </aside>
  );
}