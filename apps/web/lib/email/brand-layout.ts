/** Marca y layout base para todos los correos transaccionales de Radar Inversión. */

export const EMAIL_BRAND = {
  name: "Radar Inversión",
  site: (process.env.NEXT_PUBLIC_SITE_URL ?? "https://radarinversion.com").replace(/\/$/, ""),
  ink: "#101418",
  muted: "#5b6672",
  accent: "#c2410c",
  accentSoft: "#fff3ec",
  line: "#e6e2dc",
  bg: "#f7f5f1",
};

export function escapeHtml(s: string) {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function emailButton(href: string, label: string, primary = true) {
  const bg = primary ? EMAIL_BRAND.accent : EMAIL_BRAND.ink;
  return `<a href="${href}" style="display:inline-block;background:${bg};color:#fff;font-size:14px;font-weight:700;text-decoration:none;padding:12px 22px;border-radius:999px">${escapeHtml(label)}</a>`;
}

export function emailLayout(opts: { title: string; preheader: string; body: string; footer?: string }) {
  return `<!doctype html>
<html lang="es"><head><meta charset="utf-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/>
<title>${escapeHtml(opts.title)}</title></head>
<body style="margin:0;padding:0;background:${EMAIL_BRAND.bg};font-family:'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:${EMAIL_BRAND.ink}">
<div style="display:none;max-height:0;overflow:hidden;opacity:0">${escapeHtml(opts.preheader)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${EMAIL_BRAND.bg};padding:28px 12px">
<tr><td align="center">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px">
    <tr><td style="padding:0 4px 18px">
      <span style="display:inline-block;font-size:13px;letter-spacing:.18em;text-transform:uppercase;color:${EMAIL_BRAND.accent};font-weight:700">● ${EMAIL_BRAND.name}</span>
    </td></tr>
    <tr><td style="background:#fff;border:1px solid ${EMAIL_BRAND.line};border-radius:18px;padding:28px 26px">
      ${opts.body}
      <hr style="border:none;border-top:1px solid ${EMAIL_BRAND.line};margin:26px 0 14px"/>
      <p style="margin:0;font-size:12px;line-height:1.5;color:${EMAIL_BRAND.muted}">
        Información orientativa calculada con datos de portales y del Catastro. No es asesoramiento financiero ni una tasación oficial.
      </p>
    </td></tr>
    <tr><td style="padding:18px 6px;text-align:center;font-size:12px;color:${EMAIL_BRAND.muted}">
      ${opts.footer ?? ""}
      <p style="margin:6px 0 0"><a href="${EMAIL_BRAND.site}" style="color:${EMAIL_BRAND.muted};text-decoration:underline">radarinversion.com</a></p>
    </td></tr>
  </table>
</td></tr></table>
</body></html>`;
}