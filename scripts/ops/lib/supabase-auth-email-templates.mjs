/**
 * Plantillas HTML para Supabase Auth (Go templates: {{ .ConfirmationURL }}, {{ .Token }}, …).
 * Misma marca que apps/web/lib/email/brand-layout.ts
 */

const BRAND = {
  name: "Radar Inversión",
  site: "https://radarinversion.com",
  ink: "#101418",
  muted: "#5b6672",
  accent: "#c2410c",
  line: "#e6e2dc",
  bg: "#f7f5f1",
};

export function authEmailLayout({ title, preheader, body, footer = "" }) {
  return `<!doctype html>
<html lang="es"><head><meta charset="utf-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/>
<title>${title}</title></head>
<body style="margin:0;padding:0;background:${BRAND.bg};font-family:'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:${BRAND.ink}">
<div style="display:none;max-height:0;overflow:hidden;opacity:0">${preheader}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${BRAND.bg};padding:28px 12px">
<tr><td align="center">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px">
    <tr><td style="padding:0 4px 18px">
      <span style="display:inline-block;font-size:13px;letter-spacing:.18em;text-transform:uppercase;color:${BRAND.accent};font-weight:700">● ${BRAND.name}</span>
    </td></tr>
    <tr><td style="background:#fff;border:1px solid ${BRAND.line};border-radius:18px;padding:28px 26px">
      ${body}
      <hr style="border:none;border-top:1px solid ${BRAND.line};margin:26px 0 14px"/>
      <p style="margin:0;font-size:12px;line-height:1.5;color:${BRAND.muted}">
        Si no has solicitado este correo, puedes ignorarlo. Información orientativa, no asesoramiento financiero.
      </p>
    </td></tr>
    <tr><td style="padding:18px 6px;text-align:center;font-size:12px;color:${BRAND.muted}">
      ${footer}
      <p style="margin:6px 0 0"><a href="${BRAND.site}" style="color:${BRAND.muted};text-decoration:underline">radarinversion.com</a></p>
    </td></tr>
  </table>
</td></tr></table>
</body></html>`;
}

function btn(href, label) {
  return `<a href="${href}" style="display:inline-block;background:${BRAND.accent};color:#fff;font-size:14px;font-weight:700;text-decoration:none;padding:12px 22px;border-radius:999px">${label}</a>`;
}

export function supabaseAuthMailerTemplates(siteUrl) {
  const site = (siteUrl ?? BRAND.site).replace(/\/$/, "");
  return {
    mailer_subjects_confirmation: "Confirma tu correo — Radar Inversión",
    mailer_templates_confirmation_content: authEmailLayout({
      title: "Confirma tu correo",
      preheader: "Un paso para activar tu cuenta",
      body: `<h1 style="margin:0 0 10px;font-size:22px;line-height:1.25">Confirma tu correo</h1>
<p style="margin:0 0 16px;font-size:15px;line-height:1.65">
  Gracias por registrarte. Pulsa el botón para verificar tu dirección y entrar en la plataforma.
</p>
<div style="text-align:center;margin:20px 0">${btn("{{ .ConfirmationURL }}", "Confirmar correo")}</div>
<p style="margin:0;font-size:13px;color:${BRAND.muted};word-break:break-all">O copia este enlace: {{ .ConfirmationURL }}</p>`,
    }),

    mailer_subjects_magic_link: "Tu enlace de acceso — Radar Inversión",
    mailer_templates_magic_link_content: authEmailLayout({
      title: "Acceso sin contraseña",
      preheader: "Enlace válido una sola vez",
      body: `<h1 style="margin:0 0 10px;font-size:22px">Inicia sesión</h1>
<p style="margin:0 0 16px;font-size:15px;line-height:1.65">
  Usa este enlace para acceder. Caduca en breve y solo se puede usar una vez.
</p>
<div style="text-align:center;margin:20px 0">${btn("{{ .ConfirmationURL }}", "Entrar en Radar Inversión")}</div>`,
    }),

    mailer_subjects_recovery: "Restablece tu contraseña",
    mailer_templates_recovery_content: authEmailLayout({
      title: "Restablecer contraseña",
      preheader: "Solicitud de nueva contraseña",
      body: `<h1 style="margin:0 0 10px;font-size:22px">Nueva contraseña</h1>
<p style="margin:0 0 16px;font-size:15px;line-height:1.65">
  Hemos recibido una petición para cambiar la contraseña de tu cuenta. Si fuiste tú, pulsa el botón.
</p>
<div style="text-align:center;margin:20px 0">${btn("{{ .ConfirmationURL }}", "Elegir contraseña nueva")}</div>
<p style="margin:12px 0 0;font-size:13px;color:${BRAND.muted}">Si no solicitaste esto, ignora este mensaje.</p>`,
    }),

    mailer_subjects_email_change: "Confirma tu nuevo correo",
    mailer_templates_email_change_content: authEmailLayout({
      title: "Cambio de correo",
      preheader: "Confirma la nueva dirección",
      body: `<h1 style="margin:0 0 10px;font-size:22px">Confirmar nuevo correo</h1>
<p style="margin:0 0 16px;font-size:15px;line-height:1.65">
  Confirma <strong>{{ .NewEmail }}</strong> como dirección de tu cuenta.
</p>
<div style="text-align:center;margin:20px 0">${btn("{{ .ConfirmationURL }}", "Confirmar correo nuevo")}</div>`,
    }),

    mailer_subjects_invite: "Invitación a Radar Inversión",
    mailer_templates_invite_content: authEmailLayout({
      title: "Invitación",
      preheader: "Te han invitado a crear cuenta",
      body: `<h1 style="margin:0 0 10px;font-size:22px">Te han invitado</h1>
<p style="margin:0 0 16px;font-size:15px;line-height:1.65">
  Acepta la invitación para crear tu cuenta en ${BRAND.name}.
</p>
<div style="text-align:center;margin:20px 0">${btn("{{ .ConfirmationURL }}", "Aceptar invitación")}</div>`,
    }),

    mailer_subjects_reauthentication: "{{ .Token }} — código de verificación",
    mailer_templates_reauthentication_content: authEmailLayout({
      title: "Código de verificación",
      preheader: "Código de un solo uso",
      body: `<h1 style="margin:0 0 10px;font-size:22px">Tu código</h1>
<p style="margin:0 0 16px;font-size:15px;line-height:1.65">Introduce este código en la pantalla de seguridad:</p>
<p style="margin:0;font-size:28px;font-weight:800;letter-spacing:0.2em;text-align:center;color:${BRAND.accent}">{{ .Token }}</p>`,
    }),

    mailer_notifications_password_changed_enabled: true,
    mailer_subjects_password_changed_notification: "Contraseña actualizada",
    mailer_templates_password_changed_notification_content: authEmailLayout({
      title: "Contraseña cambiada",
      preheader: "Aviso de seguridad",
      body: `<h1 style="margin:0 0 10px;font-size:22px">Contraseña cambiada</h1>
<p style="margin:0 0 12px;font-size:15px;line-height:1.65">
  La contraseña de tu cuenta se ha actualizado hace unos instantes.
</p>
<p style="margin:0;font-size:14px;color:${BRAND.muted}">
  Si no fuiste tú, restablece la contraseña y revisa Ajustes → Seguridad en <a href="${site}/app/ajustes?tab=seguridad">${site}</a>.
</p>`,
    }),

    mailer_notifications_email_changed_enabled: true,
    mailer_subjects_email_changed_notification: "Correo de la cuenta actualizado",
    mailer_templates_email_changed_notification_content: authEmailLayout({
      title: "Correo cambiado",
      preheader: "Aviso de seguridad",
      body: `<h1 style="margin:0 0 10px;font-size:22px">Correo actualizado</h1>
<p style="margin:0 0 12px;font-size:15px;line-height:1.65">
  El correo de tu cuenta pasó de {{ .OldEmail }} a {{ .Email }}.
</p>
<p style="margin:0;font-size:14px;color:${BRAND.muted}">Si no reconoces este cambio, contacta con soporte de inmediato.</p>`,
    }),
  };
}

/** Parsea `Radar Inversión <alertas@radarinversion.com>` → { adminEmail, senderName } */
export function parseEmailFrom(raw) {
  const d = (raw ?? "Radar Inversión <alertas@radarinversion.com>").trim();
  const m = d.match(/^(.+?)\s*<([^>]+)>$/);
  if (m) return { senderName: m[1].trim(), adminEmail: m[2].trim() };
  return { senderName: "Radar Inversión", adminEmail: d };
}