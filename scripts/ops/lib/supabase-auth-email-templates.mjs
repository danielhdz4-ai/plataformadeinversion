/**
 * Plantillas HTML para Supabase Auth (Go templates: {{ .ConfirmationURL }}, {{ .Token }}, …).
 * Layout compartido: ./email-brand-layout.mjs (alineado con apps/web/lib/email/brand-layout.ts).
 */

import {
  EMAIL_BRAND,
  authEmailLayout,
  emailButton,
  emailCodeBox,
  emailFeatureGrid,
  emailHeading,
  emailHeroEyebrow,
  emailNoteBox,
} from "./email-brand-layout.mjs";

export function supabaseAuthMailerTemplates(siteUrl) {
  const site = (siteUrl ?? EMAIL_BRAND.site).replace(/\/$/, "");
  return {
    mailer_subjects_confirmation: "Confirma tu correo — Radar Inversión",
    mailer_templates_confirmation_content: authEmailLayout(
      {
        title: "Confirma tu correo",
        preheader: "Un paso para activar tu cuenta en Radar Inversión",
        body: `${emailHeroEyebrow("Registro")}
${emailHeading("Confirma tu correo", "Gracias por unirte. Verifica tu dirección y entra a explorar oportunidades con datos.")}
${emailFeatureGrid([
  { icon: "✉️", title: "Un clic", body: "El enlace caduca en breve por seguridad." },
  { icon: "🔒", title: "Cuenta segura", body: "Solo tú puedes completar este paso." },
])}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:12px 0 8px">${emailButton("{{ .ConfirmationURL }}", "Confirmar correo")}</td></tr></table>
<p style="margin:14px 0 0;font-size:12px;line-height:1.55;color:${EMAIL_BRAND.muted};word-break:break-all">Enlace alternativo: {{ .ConfirmationURL }}</p>`,
        legalFooter: "Si no te registraste en Radar Inversión, ignora este mensaje.",
      },
      site,
    ),

    mailer_subjects_magic_link: "Tu enlace de acceso — Radar Inversión",
    mailer_templates_magic_link_content: authEmailLayout(
      {
        title: "Acceso sin contraseña",
        preheader: "Enlace de un solo uso para entrar",
        body: `${emailHeroEyebrow("Acceso rápido")}
${emailHeading("Inicia sesión", "Usa el botón para entrar. El enlace caduca en breve y solo funciona una vez.")}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:12px 0">${emailButton("{{ .ConfirmationURL }}", "Entrar en Radar Inversión")}</td></tr></table>`,
      },
      site,
    ),

    mailer_subjects_recovery: "Restablece tu contraseña — Radar Inversión",
    mailer_templates_recovery_content: authEmailLayout(
      {
        title: "Restablecer contraseña",
        preheader: "Solicitud de nueva contraseña",
        body: `${emailHeroEyebrow("Seguridad")}
${emailHeading("Nueva contraseña", "Hemos recibido una petición para cambiar la contraseña de tu cuenta. Si fuiste tú, continúa aquí.")}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:12px 0">${emailButton("{{ .ConfirmationURL }}", "Elegir contraseña nueva")}</td></tr></table>
${emailNoteBox("Si no solicitaste este cambio, puedes ignorar este correo. Tu contraseña actual sigue vigente.")}`,
      },
      site,
    ),

    mailer_subjects_email_change: "Confirma tu nuevo correo — Radar Inversión",
    mailer_templates_email_change_content: authEmailLayout(
      {
        title: "Cambio de correo",
        preheader: "Confirma la nueva dirección",
        body: `${emailHeroEyebrow("Actualización")}
${emailHeading("Confirmar nuevo correo", "Confirma <strong>{{ .NewEmail }}</strong> como dirección de tu cuenta.")}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:12px 0">${emailButton("{{ .ConfirmationURL }}", "Confirmar correo nuevo")}</td></tr></table>`,
      },
      site,
    ),

    mailer_subjects_invite: "Invitación a Radar Inversión",
    mailer_templates_invite_content: authEmailLayout(
      {
        title: "Invitación",
        preheader: "Te han invitado a crear cuenta",
        body: `${emailHeroEyebrow("Invitación")}
${emailHeading("Te han invitado", `Acepta la invitación para crear tu cuenta en ${EMAIL_BRAND.name}.`)}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:12px 0">${emailButton("{{ .ConfirmationURL }}", "Aceptar invitación")}</td></tr></table>`,
      },
      site,
    ),

    mailer_subjects_reauthentication: "{{ .Token }} — código Radar Inversión",
    mailer_templates_reauthentication_content: authEmailLayout(
      {
        title: "Código de verificación",
        preheader: "Código de un solo uso",
        body: `${emailHeroEyebrow("Verificación")}
${emailHeading("Tu código", "Introduce este código en la pantalla de seguridad de Radar Inversión.")}
${emailCodeBox("{{ .Token }}")}`,
      },
      site,
    ),

    mailer_notifications_password_changed_enabled: true,
    mailer_subjects_password_changed_notification: "Contraseña actualizada — Radar Inversión",
    mailer_templates_password_changed_notification_content: authEmailLayout(
      {
        title: "Contraseña cambiada",
        preheader: "Aviso de seguridad",
        body: `${emailHeroEyebrow("Aviso")}
${emailHeading("Contraseña cambiada", "La contraseña de tu cuenta se ha actualizado hace unos instantes.")}
${emailNoteBox(`Si no fuiste tú, restablece la contraseña desde <a href="${site}/app/ajustes?tab=seguridad" style="color:${EMAIL_BRAND.accent};font-weight:700">Ajustes → Seguridad</a>.`)}`,
      },
      site,
    ),

    mailer_notifications_email_changed_enabled: true,
    mailer_subjects_email_changed_notification: "Correo actualizado — Radar Inversión",
    mailer_templates_email_changed_notification_content: authEmailLayout(
      {
        title: "Correo cambiado",
        preheader: "Aviso de seguridad",
        body: `${emailHeroEyebrow("Aviso")}
${emailHeading("Correo actualizado", "El correo de tu cuenta pasó de {{ .OldEmail }} a {{ .Email }}.")}
${emailNoteBox("Si no reconoces este cambio, contacta con soporte de inmediato.")}`,
      },
      site,
    ),
  };
}

/** Parsea `Radar Inversión <alertas@radarinversion.com>` → { adminEmail, senderName } */
export function parseEmailFrom(raw) {
  const d = (raw ?? "Radar Inversión <alertas@radarinversion.com>").trim();
  const m = d.match(/^(.+?)\s*<([^>]+)>$/);
  if (m) return { senderName: m[1].trim(), adminEmail: m[2].trim() };
  return { senderName: "Radar Inversión", adminEmail: d };
}