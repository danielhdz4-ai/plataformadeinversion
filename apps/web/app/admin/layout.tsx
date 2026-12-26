import type { Metadata } from "next";
import type { ReactNode } from "react";
import "../app/immersive.css";

export const metadata: Metadata = {
  title: "Administración",
  robots: { index: false, follow: false },
};

/** Raíz /admin: estilos compartidos; el guard está en `(protected)/layout`. */
export default function AdminRootLayout({ children }: { children: ReactNode }) {
  return children;
}