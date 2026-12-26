import type { IconName } from "@/components/app/NavIcon";

export type AdminNavItem = {
  href: string;
  label: string;
  icon: IconName;
};

export const ADMIN_NAV: AdminNavItem[] = [
  { href: "/admin", label: "Resumen", icon: "home" },
  { href: "/admin/clientes", label: "Clientes", icon: "settings" },
  { href: "/admin/leads", label: "Leads", icon: "bell" },
];

export function adminNavActive(pathname: string, href: string) {
  if (href === "/admin") return pathname === "/admin";
  return pathname.startsWith(href);
}

export function adminSectionTitle(pathname: string): string {
  if (pathname.startsWith("/admin/clientes")) return "Clientes";
  if (pathname.startsWith("/admin/leads")) return "Leads";
  return "Resumen";
}