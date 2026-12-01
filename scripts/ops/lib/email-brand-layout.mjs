/**
 * Layout de correo Radar Inversión — mantener alineado con apps/web/lib/email/brand-layout.ts
 */

export const EMAIL_BRAND = {
  name: "Radar Inversión",
  site: "https://radarinversion.com",
  ink: "#0A0A0A",
  inkSoft: "#15181c",
  muted: "#5c6570",
  mutedLight: "#8b939c",
  accent: "#c2410c",
  accentSoft: "#fff4ed",
  lime: "#E0FCB9",
  limeDark: "#7BA33A",
  line: "#e6e2dc",
  bg: "#f3f0ea",
  card: "#ffffff",
  headerTagline: "Oportunidades inmobiliarias con datos",
};

export function escapeHtml(s) {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function emailAssets(siteUrl) {
  const site = (siteUrl ?? EMAIL_BRAND.site).replace(/\/$/, "");
  return {
    logo: `${site}/brand/logo-email.png`,
    logoFallback: `${site}/brand/logo.png`,
    isotipo: `${site}/brand/isotipo.png`,
    site,
  };
}

export function emailButton(href, label, variant = "primary") {
  const styles =
    variant === "primary"
      ? `background:linear-gradient(180deg,${EMAIL_BRAND.lime} 0%,#c8f0a0 100%);color:${EMAIL_BRAND.ink};box-shadow:0 4px 14px rgba(123,163,58,0.35)`
      : variant === "ghost"
        ? `background:#fff;color:${EMAIL_BRAND.ink};border:2px solid ${EMAIL_BRAND.line}`
        : `background:${EMAIL_BRAND.ink};color:#fff;box-shadow:0 4px 14px rgba(10,10,10,0.25)`;
  return `<a href="${href}" style="display:inline-block;${styles};font-size:14px;font-weight:800;text-decoration:none;padding:14px 26px;border-radius:999px;letter-spacing:.02em">${label}</a>`;
}

export function emailHeroEyebrow(text) {
  return `<p style="margin:0 0 10px;font-size:11px;font-weight:700;letter-spacing:.22em;text-transform:uppercase;color:${EMAIL_BRAND.limeDark}">${text}</p>`;
}

export function emailHeading(text, sub = "") {
  const subBlock = sub
    ? `<p style="margin:8px 0 0;font-size:15px;line-height:1.65;color:${EMAIL_BRAND.muted};font-weight:400">${sub}</p>`
    : "";
  return `<h1 style="margin:0;font-size:26px;line-height:1.2;font-weight:800;letter-spacing:-.02em;color:${EMAIL_BRAND.ink}">${text}</h1>${subBlock}`;
}

function featureCell(it) {
  return `<td width="50%" valign="top" style="padding:6px">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:linear-gradient(145deg,#faf9f6 0%,#fff 100%);border:1px solid ${EMAIL_BRAND.line};border-radius:16px">
        <tr><td style="padding:16px 16px 14px">
          <div style="font-size:22px;line-height:1;margin-bottom:8px">${it.icon}</div>
          <div style="font-size:14px;font-weight:800;color:${EMAIL_BRAND.ink};margin-bottom:4px">${it.title}</div>
          <div style="font-size:13px;line-height:1.55;color:${EMAIL_BRAND.muted}">${it.body}</div>
        </td></tr>
      </table>
    </td>`;
}

export function emailFeatureGrid(items) {
  const built = [];
  for (let i = 0; i < items.length; i += 2) {
    const pair = items.slice(i, i + 2).map(featureCell).join("");
    const pad = items.length - i === 1 ? '<td width="50%" style="padding:6px"></td>' : "";
    built.push(`<tr>${pair}${pad}</tr>`);
  }
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:20px 0 8px">${built.join("")}</table>`;
}

export function emailCodeBox(token) {
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:16px 0 8px">
  <tr><td align="center" style="background:${EMAIL_BRAND.inkSoft};border-radius:16px;padding:22px 16px;border:1px solid #2a2f36">
    <p style="margin:0 0 6px;font-size:11px;letter-spacing:.18em;text-transform:uppercase;color:${EMAIL_BRAND.mutedLight}">Tu código</p>
    <p style="margin:0;font-size:32px;font-weight:800;letter-spacing:0.28em;color:${EMAIL_BRAND.lime};font-family:ui-monospace,Menlo,Consolas,monospace">${token}</p>
  </td></tr>
</table>`;
}

export function emailNoteBox(html) {
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:16px 0">
  <tr><td style="background:${EMAIL_BRAND.accentSoft};border-left:4px solid ${EMAIL_BRAND.accent};border-radius:0 12px 12px 0;padding:14px 16px;font-size:13px;line-height:1.6;color:${EMAIL_BRAND.ink}">${html}</td></tr>
</table>`;
}

export function emailLayout(opts, siteUrl) {
  const { title, preheader, body, footer = "", heroImage = false } = opts;
  const assets = emailAssets(siteUrl);
  const heroBand = heroImage
    ? `<tr><td style="padding:0;line-height:0">
      <div style="height:4px;background:linear-gradient(90deg,${EMAIL_BRAND.limeDark} 0%,${EMAIL_BRAND.lime} 50%,${EMAIL_BRAND.limeDark} 100%)"></div>
    </td></tr>`
    : "";
  return `<!doctype html>
<html lang="es"><head><meta charset="utf-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/>
<meta name="color-scheme" content="light"/>
<meta name="supported-color-schemes" content="light"/>
<title>${escapeHtml(title)}</title></head>
<body style="margin:0;padding:0;background:${EMAIL_BRAND.bg};font-family:'Segoe UI',system-ui,Roboto,Helvetica,Arial,sans-serif;color:${EMAIL_BRAND.ink};-webkit-font-smoothing:antialiased">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;mso-hide:all">${escapeHtml(preheader)}&#847;&zwnj;&nbsp;</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${EMAIL_BRAND.bg}">
<tr><td align="center" style="padding:32px 16px 40px">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px">
    <tr><td style="background:${EMAIL_BRAND.ink};border-radius:20px 20px 0 0;padding:28px 28px 24px;text-align:center">
      <a href="${assets.site}" style="text-decoration:none">
        <img src="${assets.logo}" width="220" height="52" alt="${EMAIL_BRAND.name}" style="display:block;margin:0 auto;max-width:100%;height:auto;border:0"/>
      </a>
      <p style="margin:14px 0 0;font-size:11px;font-weight:600;letter-spacing:.2em;text-transform:uppercase;color:#6b7280">${EMAIL_BRAND.headerTagline}</p>
    </td></tr>
    ${heroBand}
    <tr><td style="background:${EMAIL_BRAND.card};border:1px solid ${EMAIL_BRAND.line};border-top:none;border-radius:0 0 20px 20px;padding:32px 28px 26px;box-shadow:0 24px 48px rgba(10,10,10,0.06)">
      ${body}
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:28px 0 0">
        <tr><td style="border-top:1px solid ${EMAIL_BRAND.line};padding-top:18px">
          <p style="margin:0;font-size:11px;line-height:1.55;color:${EMAIL_BRAND.mutedLight}">
            Información calculada con datos de portales y del Catastro. No es asesoramiento financiero ni tasación oficial.
          </p>
        </td></tr>
      </table>
    </td></tr>
    <tr><td style="padding:22px 8px 0;text-align:center">
      <table role="presentation" cellpadding="0" cellspacing="0" align="center"><tr>
        <td style="padding:0 8px"><img src="${assets.isotipo}" width="28" height="28" alt="" style="display:block;opacity:.85"/></td>
        <td style="font-size:13px;font-weight:700;color:${EMAIL_BRAND.muted}">${EMAIL_BRAND.name}</td>
      </tr></table>
      ${footer ? `<p style="margin:12px 0 0;font-size:12px;line-height:1.5;color:${EMAIL_BRAND.muted}">${footer}</p>` : ""}
      <p style="margin:10px 0 0;font-size:12px"><a href="${assets.site}" style="color:${EMAIL_BRAND.limeDark};text-decoration:none;font-weight:700">radarinversion.com</a></p>
    </td></tr>
  </table>
</td></tr>
</table>
</body></html>`;
}

/** Alias Supabase Auth */
export function authEmailLayout(opts, siteUrl) {
  const legal =
    opts.legalFooter ??
    `Si no has solicitado este correo, puedes ignorarlo. Cuenta y seguridad en <a href="${emailAssets(siteUrl).site}/app/ajustes" style="color:${EMAIL_BRAND.accent};font-weight:700">Ajustes</a>.`;
  return emailLayout(
    {
      title: opts.title,
      preheader: opts.preheader,
      footer: opts.footer,
      heroImage: opts.heroImage ?? true,
      body: `${opts.body}<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:20px 0 0"><tr><td style="font-size:12px;line-height:1.55;color:${EMAIL_BRAND.muted}">${legal}</td></tr></table>`,
    },
    siteUrl,
  );
}