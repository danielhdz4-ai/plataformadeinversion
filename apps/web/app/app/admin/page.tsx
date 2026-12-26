import { redirect } from "next/navigation";

/** Ruta legada bajo /app — la consola vive en /admin */
export default function LegacyAdminRedirect() {
  redirect("/admin");
}