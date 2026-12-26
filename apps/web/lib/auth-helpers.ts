import { isAdminEmail } from "@/lib/admin";

/** Solo rutas internas: evita redirecciones abiertas con `next`. */
export function safeNext(raw: string | null | undefined, fallback = "/app/inicio"): string {
  if (!raw) return fallback;
  if (!raw.startsWith("/") || raw.startsWith("//") || raw.includes("\\")) return fallback;
  return raw;
}

export const ADMIN_CONSOLE_HOME = "/admin";

/** Tras login: la cuenta admin siempre entra en la consola, no en /app/inicio. */
export function postLoginPath(email: string | null | undefined, requestedNext: string | null | undefined): string {
  const next = safeNext(requestedNext);
  if (!isAdminEmail(email)) return next;
  if (next === ADMIN_CONSOLE_HOME || next.startsWith("/admin/")) return next;
  return ADMIN_CONSOLE_HOME;
}

const ERRORS: [RegExp, string][] = [
  [/invalid login credentials/i, "El correo o la contraseña no son correctos."],
  [/email not confirmed/i, "Aún no has confirmado tu correo. Revisa tu bandeja de entrada."],
  [/user already registered|already been registered/i, "Ya existe una cuenta con este correo. Inicia sesión."],
  [/password should be at least/i, "La contraseña debe tener al menos 8 caracteres."],
  [/rate limit|too many requests|after \d+ seconds/i, "Demasiados intentos. Espera un momento y vuelve a probar."],
  [/unable to validate email|invalid email/i, "El correo no es válido."],
  [/same password|different from the old/i, "La nueva contraseña debe ser distinta de la anterior."],
  [/provider is not enabled|unsupported provider/i, "El acceso con Google aún no está disponible. Usa tu correo."],
  [/network|failed to fetch/i, "No se pudo conectar. Revisa tu conexión e inténtalo de nuevo."],
];

export function authErrorMessage(message: string | undefined | null): string {
  if (!message) return "Ha ocurrido un error. Inténtalo de nuevo.";
  for (const [re, text] of ERRORS) if (re.test(message)) return text;
  return "No hemos podido completar la acción. Inténtalo de nuevo.";
}

/** Google está activado en Supabase; `NEXT_PUBLIC_GOOGLE_AUTH=0` oculta el botón. */
export const GOOGLE_AUTH_ENABLED = process.env.NEXT_PUBLIC_GOOGLE_AUTH !== "0";
