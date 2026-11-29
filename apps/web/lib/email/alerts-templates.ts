/** Plantillas de email de Radar Inversión (HTML inline, compatible con clientes de correo). */

const BRAND = {
  name: "Radar Inversión",
  site: (process.env.NEXT_PUBLIC_SITE_URL ?? "https://radarinversion.com").replace(/\/$/, ""),
  ink: "#101418",
  muted: "#5b6672",
  accent: "#c2410c",
  accentSoft: "#fff3ec",
  line: "#e6e2dc",
  bg: "#f7f5f1",
};

function eur(n: number | null | undefined) {
  if (n == null || !Number.isFinite(Number(n))) return "—";
  return `${new Intl.NumberFormat("es-ES", { maximumFractionDigits: 0 }).format(Number(n))} €`;
}

function num(n: number | null | undefined, d = 0) {
  if (n == null || !Number.isFinite(Number(n))) return "—";
  return new Intl.NumberFormat("es-ES", { maximumFractionDigits: d, minimumFractionDigits: 0 }).format(Number(n));
}

export type AlertListing = {
  id: string;
  title: string;
  price: number;
  sqm: number | null;
  city: string | null;
  postal_code: string | null;
  source_portal: string | null;
  source_url: string | null;
  thumbnail_url: string | null;
  opportunity_score: number | null;
  discount_pct: number | null;
  roi_gross: number | null;
  price_drop_pct: number | null;
  price_previous: number | null;
};

function layout(opts: { title: string; preheader: string; body: string; footer?: string }) {
  return `<!doctype html>
<html lang="es"><head><meta charset="utf-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/>
<title>${opts.title}</title></head>
<body style="margin:0;padding:0;background:${BRAND.bg};font-family:'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:${BRAND.ink}">
<div style="display:none;max-height:0;overflow:hidden;opacity:0">${opts.preheader}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${BRAND.bg};padding:28px 12px">
<tr><td align="center">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px">
    <tr><td style="padding:0 4px 18px">
      <span style="display:inline-block;font-size:13px;letter-spacing:.18em;text-transform:uppercase;color:${BRAND.accent};font-weight:700">● ${BRAND.name}</span>
    </td></tr>
    <tr><td style="background:#fff;border:1px solid ${BRAND.line};border-radius:18px;padding:28px 26px">
      ${opts.body}
      <hr style="border:none;border-top:1px solid ${BRAND.line};margin:26px 0 14px"/>
      <p style="margin:0;font-size:12px;line-height:1.5;color:${BRAND.muted}">
        Información orientativa calculada con datos de portales y del Catastro. No es asesoramiento financiero ni una tasación oficial.
      </p>
    </td></tr>
    <tr><td style="padding:18px 6px;text-align:center;font-size:12px;color:${BRAND.muted}">
      ${opts.footer ?? ""}
      <p style="margin:6px 0 0"><a href="${BRAND.site}" style="color:${BRAND.muted};text-decoration:underline">radarinversion.com</a></p>
    </td></tr>
  </table>
</td></tr></table>
</body></html>`;
}

function metric(label: string, value: string, accent = false) {
  return `<td style="padding:10px 12px;border-radius:12px;background:${accent ? BRAND.accentSoft : "#faf9f6"};text-align:left">
    <div style="font-size:10px;letter-spacing:.1em;text-transform:uppercase;color:${BRAND.muted}">${label}</div>
    <div style="font-size:16px;font-weight:700;color:${accent ? BRAND.accent : BRAND.ink}">${value}</div>
  </td>`;
}

function listingCard(l: AlertListing, index: number) {
  const url = l.source_url ?? `${BRAND.site}/app/listings/${l.id}`;
  const img = l.thumbnail_url
    ? `<img src="${l.thumbnail_url}" width="104" height="88" alt="" style="border-radius:10px;object-fit:cover;display:block"/>`
    : `<div style="width:104px;height:88px;border-radius:10px;background:#ece9e3"></div>`;
  const drop =
    l.price_drop_pct != null && l.price_drop_pct > 0
      ? `<div style="margin-top:6px;font-size:12px;color:${BRAND.accent};font-weight:600">↓ ${num(l.price_drop_pct, 1)} % · ${eur(l.price_previous)} → ${eur(l.price)}</div>`
      : "";
  const priceM2 = l.sqm && l.sqm > 0 ? `${eur(l.price / l.sqm)}/m²` : "—";
  return `<tr><td style="padding:14px 0;border-bottom:1px solid ${BRAND.line}">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>
      <td width="110" valign="top">${img}</td>
      <td valign="top" style="padding-left:14px">
        <a href="${url}" style="color:${BRAND.ink};text-decoration:none;font-weight:650;font-size:15px;line-height:1.3">
          ${index + 1}. ${escapeHtml(l.title).slice(0, 90)}
        </a>
        <div style="font-size:13px;color:${BRAND.muted};margin-top:3px">
          ${escapeHtml(l.city ?? "")}${l.postal_code ? ` · ${l.postal_code}` : ""}${l.sqm ? ` · ${num(l.sqm)} m²` : ""}
        </div>
        <table role="presentation" cellpadding="0" cellspacing="6" style="margin-top:8px"><tr>
          ${metric("Precio", eur(l.price), true)}
          ${metric("€/m²", priceM2)}
          ${l.opportunity_score != null ? metric("Score", String(l.opportunity_score)) : ""}
          ${l.roi_gross != null ? metric("ROI", `${num(l.roi_gross, 1)} %`) : ""}
        </tr></table>
        ${drop}
        <div style="margin-top:10px">
          <a href="${url}" style="display:inline-block;background:${BRAND.ink};color:#fff;font-size:13px;font-weight:600;text-decoration:none;padding:9px 16px;border-radius:999px">Ver la ficha</a>
          <a href="${BRAND.site}/app/listings/${l.id}" style="display:inline-block;margin-left:8px;color:${BRAND.muted};font-size:12px;text-decoration:underline">Análisis de rentabilidad</a>
        </div>
      </td>
    </tr></table>
  </td></tr>`;
}

function escapeHtml(s: string) {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function alertDigestEmail(opts: {
  zoneLabel: string;
  listings: AlertListing[];
  unsubscribeUrl: string;
  preferencesUrl: string;
  frequency: string;
}) {
  const n = opts.listings.length;
  const best = opts.listings[0];
  const subject =
    n === 1
      ? `Nueva oportunidad en ${opts.zoneLabel} · ${eur(best?.price)}`
      : `${n} oportunidades nuevas en ${opts.zoneLabel}`;
  const body = `
    <h1 style="margin:0 0 6px;font-size:22px;line-height:1.25">${n === 1 ? "Nueva oportunidad" : `${n} oportunidades nuevas`} en ${escapeHtml(opts.zoneLabel)}</h1>
    <p style="margin:0 0 8px;font-size:14px;color:${BRAND.muted}">
      Detectadas en las últimas 48 h, ordenadas por nuestra puntuación de oportunidad (descuento sobre mercado, rentabilidad estimada y bajadas de precio verificadas).
    </p>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:10px">
      ${opts.listings.map(listingCard).join("")}
    </table>
    <div style="margin-top:22px;text-align:center">
      <a href="${BRAND.site}/app/oportunidades" style="display:inline-block;background:${BRAND.accent};color:#fff;font-size:14px;font-weight:700;text-decoration:none;padding:12px 22px;border-radius:999px">Ver todas las oportunidades</a>
    </div>`;
  const footer = `<p style="margin:0 0 4px">Recibes este correo porque activaste alertas (${opts.frequency === "instant" ? "al instante" : opts.frequency === "weekly" ? "semanales" : "diarias"}).</p>
    <p style="margin:0"><a href="${opts.preferencesUrl}" style="color:${BRAND.muted}">Gestionar alertas</a> · <a href="${opts.unsubscribeUrl}" style="color:${BRAND.muted}">Darse de baja</a></p>`;
  return {
    subject,
    html: layout({ title: subject, preheader: `${n} inmuebles bajo mercado en ${opts.zoneLabel}`, body, footer }),
  };
}

export function alertWelcomeEmail(opts: { zoneLabel: string; frequency: string; unsubscribeUrl: string }) {
  const subject = `Alertas activadas: ${opts.zoneLabel}`;
  const body = `
    <h1 style="margin:0 0 8px;font-size:22px">Alertas activadas 🎯</h1>
    <p style="margin:0 0 10px;font-size:14px;line-height:1.6">
      Te avisaremos cuando aparezca en <strong>${escapeHtml(opts.zoneLabel)}</strong> un inmueble por debajo de mercado que cumpla tus filtros.
      Frecuencia: <strong>${opts.frequency === "instant" ? "al instante" : opts.frequency === "weekly" ? "semanal" : "diaria"}</strong>.
    </p>
    <p style="margin:0 0 10px;font-size:14px;line-height:1.6;color:${BRAND.muted}">
      Analizamos descuento sobre precio de mercado, ROI bruto estimado con alquileres reales, bajadas de precio y año catastral (potencial de reforma).
    </p>
    <div style="text-align:center;margin-top:18px"><a href="${BRAND.site}/app/oportunidades" style="display:inline-block;background:${BRAND.ink};color:#fff;font-size:14px;font-weight:600;text-decoration:none;padding:12px 22px;border-radius:999px">Explorar ahora</a></div>`;
  const footer = `<p style="margin:0"><a href="${opts.unsubscribeUrl}" style="color:${BRAND.muted}">Darse de baja</a></p>`;
  return { subject, html: layout({ title: subject, preheader: `Alertas de ${opts.zoneLabel}`, body, footer }) };
}

export function priceDropEmail(opts: {
  zoneLabel: string;
  listings: AlertListing[];
  unsubscribeUrl: string;
  preferencesUrl: string;
}) {
  const n = opts.listings.length;
  const subject = n === 1 ? `Bajada de precio en ${opts.zoneLabel}` : `${n} bajadas de precio en ${opts.zoneLabel}`;
  const body = `
    <h1 style="margin:0 0 6px;font-size:22px">Bajada de precio verificada</h1>
    <p style="margin:0 0 8px;font-size:14px;color:${BRAND.muted}">Vendedores que ya han cedido. Suele ser el mejor momento para negociar.</p>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0">${opts.listings.map(listingCard).join("")}</table>`;
  const footer = `<p style="margin:0"><a href="${opts.preferencesUrl}" style="color:${BRAND.muted}">Gestionar alertas</a> · <a href="${opts.unsubscribeUrl}" style="color:${BRAND.muted}">Darse de baja</a></p>`;
  return { subject, html: layout({ title: subject, preheader: `${n} bajadas verificadas`, body, footer }) };
}

export { BRAND };
