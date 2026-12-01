import { redirect } from "next/navigation";

/** El radar vive en `/app/scan/nuevo` (búsqueda + historial). */
export default function ScanIndexPage() {
  redirect("/app/scan/nuevo");
}