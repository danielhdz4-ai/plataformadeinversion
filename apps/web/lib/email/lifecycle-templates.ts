import { PLANS, type PlanId } from "@/lib/plans";
import {
  EMAIL_BRAND,
  emailButton,
  emailFeatureGrid,
  emailHeading,
  emailHeroEyebrow,
  emailLayout,
  emailNoteBox,
  escapeHtml,
} from "@/lib/email/brand-layout";

function greet(name?: string) {
  const n = name?.trim();
  return n ? `Hola, ${escapeHtml(n)}` : "Hola";
}

/** Bienvenida tras confirmar cuenta o primer acceso con sesión. */
export function accountWelcomeEmail(opts: { name?: string; planIntent?: PlanId | string | null }) {
  const subject = "Bienvenido a Radar Inversión";
  const plan =
    opts.planIntent && opts.planIntent !== "free" && opts.planIntent in PLANS
      ? PLANS[opts.planIntent as PlanId].name
      : null;
  const planHint = plan
    ? emailNoteBox(
        `Registraste interés por el plan <strong>${escapeHtml(plan)}</strong>. Actívalo cuando quieras en <a href="${EMAIL_BRAND.site}/app/premium" style="color:${EMAIL_BRAND.accent};font-weight:700">Planes</a>.`,
      )
    : "";
  const body = `
    ${emailHeroEyebrow("Cuenta activa")}
    ${emailHeading(`${greet(opts.name)} 👋`, "Tu radar ya está encendido. Detecta oportunidades, compara zonas y estima rentabilidad con datos reales.")}
    ${planHint}
    ${emailFeatureGrid([
      { icon: "📡", title: "Oportunidades", body: "Ranking con score, ROI estimado y bajadas de precio." },
      { icon: "🗺️", title: "Explorar", body: "Mapa interactivo y filtros por ciudad o código postal." },
      { icon: "🎯", title: "Scan", body: "Dibuja una zona en el mapa y recibe el informe ordenado." },
      { icon: "🔔", title: "Alertas", body: "Avisos por correo cuando aparezca algo que encaje." },
    ])}
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:8px 0 4px">
      ${emailButton(`${EMAIL_BRAND.site}/app/inicio`, "Entrar a Radar Inversión")}
    </td></tr></table>`;
  return {
    subject,
    html: emailLayout({
      title: subject,
      preheader: "Empieza a explorar oportunidades inmobiliarias con datos",
      body,
      heroAccent: true,
    }),
  };
}

export function planActivatedEmail(opts: { planId: PlanId; name?: string }) {
  const plan = PLANS[opts.planId];
  const subject = `Plan ${plan.name} activado — Radar Inversión`;
  const body = `
    ${emailHeroEyebrow("Suscripción confirmada")}
    ${emailHeading(greet(opts.name), `Tu plan <strong>${escapeHtml(plan.name)}</strong> (${plan.priceMonthlyEur} €/mes) está activo. Ya tienes todas las funciones incluidas.`)}
    <p style="margin:0 0 16px;font-size:14px;line-height:1.6;color:${EMAIL_BRAND.muted}">${escapeHtml(plan.tagline)}</p>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:8px 0">
      ${emailButton(`${EMAIL_BRAND.site}/app/ajustes?tab=plan`, "Ver mi plan", "secondary")}
    </td></tr></table>`;
  return {
    subject,
    html: emailLayout({
      title: subject,
      preheader: `Suscripción ${plan.name} confirmada`,
      body,
      footer: "Sin permanencia: gestiona o cancela desde Ajustes → Plan.",
      heroAccent: true,
    }),
  };
}

export function planCanceledEmail(opts: { name?: string; periodEnd?: string | null }) {
  const subject = "Tu suscripción ha finalizado";
  const when = opts.periodEnd
    ? `El acceso de pago termina el <strong>${escapeHtml(
        new Date(opts.periodEnd).toLocaleDateString("es-ES", { dateStyle: "long" }),
      )}</strong>.`
    : "Ya no tienes un plan de pago activo.";
  const body = `
    ${emailHeroEyebrow("Cambio de plan")}
    ${emailHeading(greet(opts.name), `Hemos registrado la cancelación. ${when} Puedes seguir con la vista gratuita o volver cuando quieras.`)}
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:8px 0">
      ${emailButton(`${EMAIL_BRAND.site}/app/premium`, "Ver planes")}
    </td></tr></table>`;
  return {
    subject,
    html: emailLayout({ title: subject, preheader: "Cambio en tu suscripción", body, heroAccent: true }),
  };
}

export function scanCompleteEmail(opts: { scanUrl: string; zoneHint?: string }) {
  const subject = "Tu scan por zona está listo";
  const zone = opts.zoneHint ? ` en <strong>${escapeHtml(opts.zoneHint)}</strong>` : "";
  const body = `
    ${emailHeroEyebrow("Scan completado")}
    ${emailHeading(
      "Resultados listos",
      `La búsqueda que pediste${zone} ha terminado. El ranking usa renta con comparables en BD (misma lógica que la ficha). Abre cada piso para ver trazabilidad completa.`
    )}
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:8px 0">
      ${emailButton(opts.scanUrl, "Ver resultados del scan")}
    </td></tr></table>`;
  return {
    subject,
    html: emailLayout({ title: subject, preheader: "Resultados listos para revisar", body, heroAccent: true }),
  };
}

export function ownerLeadAckEmail() {
  const subject = "Hemos recibido tu solicitud";
  const body = `
    ${emailHeroEyebrow("Propietarios")}
    ${emailHeading("Solicitud recibida", "Revisaremos los datos que nos has enviado y te responderemos a este mismo correo.")}
    ${emailNoteBox(
      "Cualquier valoración u orientación que compartamos es informativa y no constituye tasación oficial ni compromiso de compra o venta.",
    )}`;
  return { subject, html: emailLayout({ title: subject, preheader: "Te respondemos pronto", body, heroAccent: true }) };
}

export function investorLeadAckEmail() {
  const subject = "Interés registrado — red de inversores";
  const body = `
    ${emailHeroEyebrow("Red patrimonial")}
    ${emailHeading("Gracias por tu interés", "Hemos guardado tu perfil. Si encaja con oportunidades confidenciales, te contactaremos por correo.")}`;
  return { subject, html: emailLayout({ title: subject, preheader: "Alta en la red de inversores", body, heroAccent: true }) };
}

export function ownerLeadOpsEmail(fields: Record<string, unknown>) {
  const rows = Object.entries(fields)
    .filter(([, v]) => v != null && v !== "")
    .map(
      ([k, v]) =>
        `<tr><td style="padding:8px 12px 8px 0;font-weight:700;vertical-align:top;color:${EMAIL_BRAND.muted};font-size:12px;text-transform:uppercase;letter-spacing:.06em">${escapeHtml(k)}</td><td style="padding:8px 0;font-size:14px">${escapeHtml(
          typeof v === "object" ? JSON.stringify(v) : String(v),
        )}</td></tr>`,
    )
    .join("");
  const subject = `[Propietario] ${fields.asset_type ?? "activo"}`;
  const body = `${emailHeroEyebrow("Nuevo lead")}${emailHeading("Propietario — formulario", "Datos recibidos desde /vender")}<table role="presentation" style="margin-top:12px;width:100%">${rows}</table>`;
  return { subject, html: emailLayout({ title: subject, preheader: "Lead desde /vender", body }) };
}

/** Aviso interno: nuevo registro de cliente (correo real). */
export function adminNewSignupEmail(opts: {
  email: string;
  name?: string;
  planIntent?: string | null;
  createdAt?: string;
  provider?: string | null;
}) {
  const subject = `[Cliente nuevo] ${opts.email}`;
  const when = opts.createdAt
    ? new Date(opts.createdAt).toLocaleString("es-ES", { dateStyle: "short", timeStyle: "short" })
    : "—";
  const rows = [
    ["Correo", opts.email],
    ["Nombre", opts.name?.trim() || "—"],
    ["Plan al registrarse", opts.planIntent?.trim() || "Gratis"],
    ["Alta", when],
    ["Proveedor", opts.provider || "email"],
  ]
    .map(
      ([k, v]) =>
        `<tr><td style="padding:8px 12px 8px 0;font-weight:700;vertical-align:top;color:${EMAIL_BRAND.muted};font-size:12px;text-transform:uppercase">${escapeHtml(k)}</td><td style="padding:8px 0;font-size:14px">${escapeHtml(v)}</td></tr>`,
    )
    .join("");
  const body = `
    ${emailHeroEyebrow("Nuevo registro")}
    ${emailHeading("Cliente real registrado", "Un usuario ha creado cuenta en Radar Inversión (excluye probes QA).")}
    <table role="presentation" style="margin-top:12px;width:100%">${rows}</table>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:16px 0 4px">
      ${emailButton(`${EMAIL_BRAND.site}/admin/clientes`, "Ver consola admin")}
    </td></tr></table>`;
  return {
    subject,
    html: emailLayout({ title: subject, preheader: `Nuevo cliente: ${opts.email}`, body }),
  };
}

export function investorLeadOpsEmail(fields: Record<string, unknown>) {
  const rows = Object.entries(fields)
    .filter(([, v]) => v != null && v !== "")
    .map(
      ([k, v]) =>
        `<tr><td style="padding:8px 12px 8px 0;font-weight:700">${escapeHtml(k)}</td><td>${escapeHtml(
          Array.isArray(v) ? v.join(", ") : String(v),
        )}</td></tr>`,
    )
    .join("");
  const subject = "[Inversor] Alta red patrimonial";
  const body = `${emailHeroEyebrow("Nuevo lead")}${emailHeading("Inversor — formulario", "Alta en red patrimonial")}<table role="presentation" style="margin-top:12px">${rows}</table>`;
  return { subject, html: emailLayout({ title: subject, preheader: "Formulario inversor", body }) };
}