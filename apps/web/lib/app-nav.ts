import type { IconName } from "@/components/app/NavIcon";

export type AppNavItem = {
  href: string;
  label: string;
  icon: IconName;
};

export const APP_NAV: AppNavItem[] = [
  { href: "/app/inicio", label: "Inicio", icon: "home" },
  { href: "/app/oportunidades", label: "Oportunidades", icon: "opportunities" },
  { href: "/app/chollos", label: "Chollos", icon: "chollos" },
  { href: "/app/explorar", label: "Explorar", icon: "explore" },
  { href: "/app/scan/nuevo", label: "Scan", icon: "scan" },
  { href: "/app/calculator", label: "Calculadora", icon: "calculator" },
  { href: "/app/guardados", label: "Guardados", icon: "saved" },
  { href: "/app/alertas", label: "Alertas", icon: "bell" },
];

/** Recursos editoriales (web pública). */
export const APP_NAV_RESOURCES: AppNavItem[] = [{ href: "/blog", label: "Blog", icon: "blog" }];

/** Secundarios: abajo en la barra lateral. */
export const APP_NAV_FOOTER: AppNavItem[] = [{ href: "/app/ajustes", label: "Ajustes", icon: "settings" }];

export function navItemActive(pathname: string, href: string) {
  if (href === "/blog") return pathname === "/blog" || pathname.startsWith("/blog/");
  if (href.includes("/scan")) return pathname.startsWith("/app/scan");
  if (href.includes("/inicio")) return pathname === "/app" || pathname.startsWith("/app/inicio");
  if (href === "/app/ajustes") {
    return pathname.startsWith("/app/ajustes") || pathname.startsWith("/app/configuracion");
  }
  return pathname.startsWith(href);
}