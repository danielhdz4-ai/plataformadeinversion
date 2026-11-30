/** Plantillas de email de alertas (oportunidades, bajadas de precio). */

import { EMAIL_BRAND as BRAND, emailLayout, escapeHtml } from "@/lib/email/brand-layout";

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
    html: emailLayout({ title: subject, preheader: `${n} inmuebles bajo mercado en ${opts.zoneLabel}`, body, footer }),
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
  return { subject, html: emailLayout({ title: subject, preheader: `Alertas de ${opts.zoneLabel}`, body, footer }) };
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
  return { subject, html: emailLayout({ title: subject, preheader: `${n} bajadas verificadas`, body, footer }) };
}

export { BRAND };
