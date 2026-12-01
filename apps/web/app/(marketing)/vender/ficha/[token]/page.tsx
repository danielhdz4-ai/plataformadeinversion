import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";

export const metadata: Metadata = {
  title: "Ficha confidencial",
  robots: { index: false, follow: false },
};

export default async function TeaserPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const admin = createAdminClient();
  const { data: tok } = await admin.from("lead_teaser_tokens").select("*").eq("token", token).maybeSingle();
  if (!tok || new Date(tok.expires_at) < new Date()) notFound();

  const { data: lead } = await admin.from("owner_leads").select("*").eq("id", tok.owner_lead_id).single();
  if (!lead) notFound();

  return (
    <article className="ds ds-light mx-auto max-w-[640px] px-5 py-24 sm:px-8 print:py-8">
      <p className="text-xs uppercase tracking-widest text-[var(--ds-mute)]">Ficha ciega · confidencial</p>
      <h1 className="mt-4 font-heading text-3xl font-light">Oportunidad anonimizada</h1>
      <p className="mt-2 text-sm text-[var(--ds-mute)]">
        Sin nombre del propietario, contacto ni dirección exacta. Caduca el{" "}
        {new Date(tok.expires_at).toLocaleDateString("es-ES")}.
      </p>
      <dl className="mt-10 space-y-4 border-y border-[var(--ds-line)] py-8">
        <Package label="Tipo de activo" value={String(lead.asset_type).replace(/-/g, " ")} />
        <Package label="Zona" value={[lead.municipality, lead.neighborhood].filter(Boolean).join(" · ")} />
        {lead.surface_m2 ? <Package label="Superficie aprox." value={`${lead.surface_m2} m²`} /> : null}
        {lead.condition ? <Package label="Estado" value={lead.condition} /> : null}
        {lead.occupancy ? <Package label="Situación" value={lead.occupancy} /> : null}
        {lead.description ? <Package label="Notas" value={lead.description} /> : null}
      </dl>
      <p className="text-xs text-[var(--ds-mute)]">
        Valoración orientativa, no vinculante y no es una tasación oficial. Para más información contacta con Radar
        Inversión como inversor registrado.
      </p>
      <p className="mt-8 text-sm">
        Puedes guardar esta página como PDF con <kbd className="rounded border px-1">Ctrl+P</kbd> o imprimir desde el
        navegador.
      </p>
    </article>
  );
}

function Package({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs uppercase tracking-widest text-[var(--ds-mute)]">{label}</dt>
      <dd className="mt-1 text-lg">{value}</dd>
    </div>
  );
}