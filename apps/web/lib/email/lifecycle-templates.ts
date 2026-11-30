import { PLANS, type PlanId } from "@/lib/plans";
import { EMAIL_BRAND, emailButton, emailLayout, escapeHtml } from "@/lib/email/brand-layout";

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
    ? `<p style="margin:0 0 12px;font-size:14px;line-height:1.6">Registraste interés por el plan <strong>${escapeHtml(plan)}</strong>. Puedes activarlo cuando quieras desde <a href="${EMAIL_BRAND.site}/app/premium">Planes</a>.</p>`
    : "";
  const body = `
    <h1 style="margin:0 0 8px;font-size:22px;line-height:1.25">${greet(opts.name)} 👋</h1>
    <p style="margin:0 0 12px;font-size:15px;line-height:1.65">
      Tu cuenta ya está lista. Radar Inversión te ayuda a detectar pisos por debajo de mercado, estimar rentabilidad y comparar zonas con datos reales.
    </p>
    ${planHint}
  <ul style="margin:0 0 16px;padding-left:20px;font-size:14px;line-height:1.7;color:${EMAIL_BRAND.muted}">
    <li><strong>Oportunidades</strong>: ranking con score, ROI y bajadas de precio.</li>
    <li><strong>Explorar</strong>: mapa y filtros por código postal o ciudad.</li>
    <li><strong>Scan</strong>: búsqueda por zona dibujada en el mapa.</li>
    <li><strong>Alertas</strong>: avisos por correo cuando salga algo que encaje.</li>
  </ul>
  <div style="text-align:center;margin-top:18px">${emailButton(`${EMAIL_BRAND.site}/app/inicio`, "Entrar a la plataforma")}</div>`;
  return {
    subject,
    html: emailLayout({
      title: subject,
      preheader: "Empieza a explorar oportunidades inmobiliarias con datos",
      body,
    }),
  };
}

export function planActivatedEmail(opts: { planId: PlanId; name?: string }) {
  const plan = PLANS[opts.planId];
  const subject = `Plan ${plan.name} activado`;
  const body = `
    <h1 style="margin:0 0 8px;font-size:22px">${greet(opts.name)}</h1>
    <p style="margin:0 0 12px;font-size:15px;line-height:1.65">
      Tu suscripción <strong>${escapeHtml(plan.name)}</strong> (${plan.priceMonthlyEur} €/mes) está activa. Ya tienes acceso a las funciones de tu plan.
    </p>
    <p style="margin:0 0 12px;font-size:14px;line-height:1.6;color:${EMAIL_BRAND.muted}">${escapeHtml(plan.tagline)}</p>
    <div style="text-align:center;margin-top:18px">
      ${emailButton(`${EMAIL_BRAND.site}/app/ajustes?tab=plan`, "Ver mi plan", false)}
    </div>`;
  return {
    subject,
    html: emailLayout({
      title: subject,
      preheader: `Suscripción ${plan.name} confirmada`,
      body,
      footer: `<p style="margin:0">Sin permanencia: gestiona o cancela tu suscripción desde Ajustes → Plan.</p>`,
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
    <h1 style="margin:0 0 8px;font-size:22px">${greet(opts.name)}</h1>
    <p style="margin:0 0 12px;font-size:15px;line-height:1.65">
      Hemos registrado la cancelación de tu suscripción. ${when} Puedes seguir usando la vista previa gratuita o volver a contratar cuando quieras.
    </p>
    <div style="text-align:center;margin-top:18px">${emailButton(`${EMAIL_BRAND.site}/app/premium`, "Ver planes")}</div>`;
  return {
    subject,
    html: emailLayout({ title: subject, preheader: "Cambio en tu suscripción", body }),
  };
}

export function scanCompleteEmail(opts: { scanUrl: string; zoneHint?: string }) {
  const subject = "Tu scan por zona está listo";
  const zone = opts.zoneHint ? ` en <strong>${escapeHtml(opts.zoneHint)}</strong>` : "";
  const body = `
    <h1 style="margin:0 0 8px;font-size:22px">Scan completado</h1>
    <p style="margin:0 0 14px;font-size:15px;line-height:1.65">
      La búsqueda que pediste${zone} ha terminado. Los inmuebles ya están ordenados por oportunidad.
    </p>
    <div style="text-align:center">${emailButton(opts.scanUrl, "Ver resultados del scan")}</div>`;
  return {
    subject,
    html: emailLayout({ title: subject, preheader: "Resultados listos para revisar", body }),
  };
}

export function ownerLeadAckEmail() {
  const subject = "Hemos recibido tu solicitud";
  const body = `
    <h1 style="margin:0 0 8px;font-size:22px">Solicitud recibida</h1>
    <p style="margin:0 0 12px;font-size:15px;line-height:1.65">
      Gracias por contactar con Radar Inversión. Revisaremos los datos que nos has enviado y te responderemos a este mismo correo.
    </p>
    <p style="margin:0;font-size:13px;line-height:1.6;color:${EMAIL_BRAND.muted}">
      Cualquier valoración u orientación que compartamos es informativa y no constituye tasación oficial ni compromiso de compra o venta.
    </p>`;
  return { subject, html: emailLayout({ title: subject, preheader: "Te respondemos pronto", body }) };
}

export function investorLeadAckEmail() {
  const subject = "Interés registrado — red de inversores";
  const body = `
    <h1 style="margin:0 0 8px;font-size:22px">Gracias por tu interés</h1>
    <p style="margin:0 0 12px;font-size:15px;line-height:1.65">
      Hemos guardado tu perfil de inversor. Si encaja con oportunidades confidenciales o mandatos privados, te contactaremos por correo.
    </p>`;
  return { subject, html: emailLayout({ title: subject, preheader: "Alta en la red de inversores", body }) };
}

export function ownerLeadOpsEmail(fields: Record<string, unknown>) {
  const rows = Object.entries(fields)
    .filter(([, v]) => v != null && v !== "")
    .map(
      ([k, v]) =>
        `<tr><td style="padding:6px 12px 6px 0;font-weight:600;vertical-align:top">${escapeHtml(k)}</td><td style="padding:6px 0">${escapeHtml(
          typeof v === "object" ? JSON.stringify(v) : String(v),
        )}</td></tr>`,
    )
    .join("");
  const subject = `[Propietario] ${fields.asset_type ?? "activo"}`;
  const body = `<h1 style="margin:0 0 12px;font-size:18px">Nuevo lead propietario</h1><table role="presentation">${rows}</table>`;
  return { subject, html: emailLayout({ title: subject, preheader: "Lead desde /vender", body }) };
}

export function investorLeadOpsEmail(fields: Record<string, unknown>) {
  const rows = Object.entries(fields)
    .filter(([, v]) => v != null && v !== "")
    .map(
      ([k, v]) =>
        `<tr><td style="padding:6px 12px 6px 0;font-weight:600">${escapeHtml(k)}</td><td>${escapeHtml(
          Array.isArray(v) ? v.join(", ") : String(v),
        )}</td></tr>`,
    )
    .join("");
  const subject = "[Inversor] Alta red patrimonial";
  const body = `<h1 style="margin:0 0 12px;font-size:18px">Nuevo interés inversor</h1><table>${rows}</table>`;
  return { subject, html: emailLayout({ title: subject, preheader: "Formulario inversor", body }) };
}