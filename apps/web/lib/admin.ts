/**
 * Cuentas de administración. El correo solo llega a la sesión cuando está
 * verificado (confirmación por enlace o acceso con Google), así que la
 * comprobación por correo es segura en el cliente para decidir qué mostrar.
 * Los permisos reales en base de datos los fija la migración `admin_access`.
 */
const DEFAULT_ADMINS = ["admin.radarinversion@gmail.com"];

const extra = (process.env.NEXT_PUBLIC_ADMIN_EMAILS ?? "")
  .split(",")
  .map((e) => e.trim().toLowerCase())
  .filter(Boolean);

export const ADMIN_EMAILS: readonly string[] = [...new Set([...DEFAULT_ADMINS, ...extra])];

export function isAdminEmail(email: string | null | undefined): boolean {
  return !!email && ADMIN_EMAILS.includes(email.trim().toLowerCase());
}
