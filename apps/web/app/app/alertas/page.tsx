"use client";

import { AppCard, AppPage, AppPageBody, AppPageHeader, AppPillButton, AppSectionTitle } from "@/components/ui/AppPage";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";

type Alert = {
  id: string;
  email: string;
  zone_type: "cp" | "city" | string;
  postal_codes: string[] | null;
  city_slug: string | null;
  max_price: number | null;
  min_sqm: number | null;
  min_score: number;
  min_roi: number | null;
  frequency: "instant" | "daily" | "weekly" | string;
  paused: boolean;
  last_sent_at: string | null;
  created_at: string;
};

const FREQUENCIES: { id: Alert["frequency"]; label: string; hint: string }[] = [
  { id: "instant", label: "Al instante", hint: "En el primer barrido del día si hay novedades" },
  { id: "daily", label: "Diario", hint: "Un resumen cada mañana a las 08:00" },
  { id: "weekly", label: "Semanal", hint: "Resumen cada lunes" },
];

const eur = (n: number | null | undefined) =>
  n == null ? "—" : `${new Intl.NumberFormat("es-ES", { maximumFractionDigits: 0 }).format(n)} €`;

function zoneText(a: Alert) {
  if (a.zone_type === "city" && a.city_slug) {
    return a.city_slug.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
  }
  const cps = (a.postal_codes ?? []).filter(Boolean);
  if (!cps.length) return "toda España";
  return cps.length <= 3 ? `CP ${cps.join(", ")}` : `${cps[0]} + ${cps.length - 1} CP más`;
}

const field =
  "w-full rounded-xl border border-line bg-surface px-3 py-2 text-sm text-ink outline-none transition focus:border-lime";

export default function AlertasPage() {
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [loading, setLoading] = useState(true);
  const [needsAuth, setNeedsAuth] = useState(false);
  const [email, setEmail] = useState("");
  const [zoneMode, setZoneMode] = useState<"cp" | "city">("cp");
  const [cpInput, setCpInput] = useState("");
  const [cityInput, setCityInput] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [minSqm, setMinSqm] = useState("");
  const [minScore, setMinScore] = useState("55");
  const [minRoi, setMinRoi] = useState("");
  const [frequency, setFrequency] = useState<Alert["frequency"]>("daily");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  const load = useCallback(async () => {
    const r = await fetch("/api/alerts");
    if (r.status === 401) {
      setNeedsAuth(true);
      setLoading(false);
      return;
    }
    const d = await r.json().catch(() => ({}));
    setAlerts(d.alerts ?? []);
    setLoading(false);
    if (d.alerts?.[0]?.email) setEmail((e) => e || d.alerts[0].email);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const postalCodes = useMemo(
    () =>
      cpInput
        .split(/[,\s;]+/)
        .map((c) => c.replace(/\D/g, ""))
        .filter((c) => c.length === 5)
        .slice(0, 60),
    [cpInput]
  );

  async function create() {
    setSaving(true);
    setMessage(null);
    const res = await fetch("/api/alerts", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        zoneType: zoneMode,
        postalCodes: zoneMode === "cp" ? postalCodes : [],
        citySlug: zoneMode === "city" ? cityInput.trim().toLowerCase().replace(/\s+/g, "-") : null,
        maxPrice: maxPrice ? Number(maxPrice.replace(/\D/g, "")) : null,
        minSqm: minSqm ? Number(minSqm.replace(/\D/g, "")) : null,
        minScore: minScore ? Number(minScore) : 55,
        minRoi: minRoi ? Number(minRoi.replace(",", ".")) : null,
        frequency,
        email: email.trim(),
      }),
    });
    const d = await res.json().catch(() => ({}));
    setSaving(false);
    if (!res.ok) {
      setMessage({ ok: false, text: d.error ?? "No se pudo crear la alerta." });
      return;
    }
    setMessage({ ok: true, text: "Alerta creada. Te hemos enviado un correo de confirmación." });
    setCpInput("");
    setCityInput("");
    await load();
  }

  async function togglePause(a: Alert) {
    setAlerts((prev) => prev.map((x) => (x.id === a.id ? { ...x, paused: !x.paused } : x)));
    await fetch("/api/alerts", {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ id: a.id, paused: !a.paused }),
    });
  }

  async function remove(a: Alert) {
    setAlerts((prev) => prev.filter((x) => x.id !== a.id));
    await fetch(`/api/alerts?id=${a.id}`, { method: "DELETE" });
  }

  async function changeFrequency(a: Alert, f: Alert["frequency"]) {
    setAlerts((prev) => prev.map((x) => (x.id === a.id ? { ...x, frequency: f } : x)));
    await fetch("/api/alerts", {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ id: a.id, frequency: f }),
    });
  }

  const canCreate = email.includes("@") && (zoneMode === "cp" ? postalCodes.length > 0 : cityInput.trim().length >= 2);

  return (
    <AppPage>
      <AppPageHeader
        kicker="Alertas"
        title="Avisos de oportunidades"
        description="Te avisamos por email cuando aparece un inmueble bajo mercado en tus zonas, con descuento verificado, bajada de precio o ROI alto."
        meta={alerts.length ? `${alerts.filter((a) => !a.paused).length} activas · ${alerts.length} en total` : undefined}
      />
      <AppPageBody>
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
          <AppCard className="p-5">
            <AppSectionTitle title="Nueva alerta" hint="Los filtros finos son opcionales: con la zona ya empezamos." />

            {needsAuth && (
              <div className="mb-4 rounded-xl border border-line bg-surface p-3 text-sm text-ink-muted">
                <Link href="/iniciar-sesion" className="font-semibold text-lime underline">
                  Inicia sesión
                </Link>{" "}
                para guardar tus alertas y recibir avisos.
              </div>
            )}

            <div className="space-y-4">
              <label className="block">
                <span className="mb-1 block text-xs font-semibold uppercase tracking-wider text-ink-muted">Email</span>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="tu@email.com"
                  className={field}
                  autoComplete="email"
                />
              </label>

              <div>
                <span className="mb-1 block text-xs font-semibold uppercase tracking-wider text-ink-muted">Zona</span>
                <div className="mb-2 inline-flex rounded-full border border-line bg-surface p-1 text-xs">
                  {(["cp", "city"] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setZoneMode(m)}
                      className={`rounded-full px-3 py-1.5 font-semibold transition ${
                        zoneMode === m ? "bg-lime text-lime-ink" : "text-ink-muted hover:text-ink"
                      }`}
                    >
                      {m === "cp" ? "Códigos postales" : "Ciudad"}
                    </button>
                  ))}
                </div>
                {zoneMode === "cp" ? (
                  <>
                    <input
                      value={cpInput}
                      onChange={(e) => setCpInput(e.target.value)}
                      placeholder="28041, 08001, 46001"
                      className={field}
                      inputMode="numeric"
                    />
                    <p className="mt-1 text-[11px] text-ink-muted">
                      {postalCodes.length ? `${postalCodes.length} CP válidos` : "Separa por comas o espacios"} · máx. 60
                    </p>
                  </>
                ) : (
                  <input
                    value={cityInput}
                    onChange={(e) => setCityInput(e.target.value)}
                    placeholder="Madrid, Barcelona, Valencia…"
                    className={field}
                  />
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <label className="block">
                  <span className="mb-1 block text-xs font-semibold uppercase tracking-wider text-ink-muted">Precio máx.</span>
                  <input
                    value={maxPrice}
                    onChange={(e) => setMaxPrice(e.target.value)}
                    placeholder="250000"
                    inputMode="numeric"
                    className={field}
                  />
                </label>
                <label className="block">
                  <span className="mb-1 block text-xs font-semibold uppercase tracking-wider text-ink-muted">M² mín.</span>
                  <input
                    value={minSqm}
                    onChange={(e) => setMinSqm(e.target.value)}
                    placeholder="60"
                    inputMode="numeric"
                    className={field}
                  />
                </label>
                <label className="block">
                  <span className="mb-1 block text-xs font-semibold uppercase tracking-wider text-ink-muted">ROI mín. %</span>
                  <input
                    value={minRoi}
                    onChange={(e) => setMinRoi(e.target.value)}
                    placeholder="6"
                    inputMode="decimal"
                    className={field}
                  />
                </label>
                <label className="block">
                  <span className="mb-1 block text-xs font-semibold uppercase tracking-wider text-ink-muted">Score mín.</span>
                  <input
                    value={minScore}
                    onChange={(e) => setMinScore(e.target.value.replace(/\D/g, ""))}
                    placeholder="55"
                    inputMode="numeric"
                    className={field}
                  />
                </label>
              </div>

              <div>
                <span className="mb-1 block text-xs font-semibold uppercase tracking-wider text-ink-muted">Frecuencia</span>
                <div className="grid gap-2 sm:grid-cols-3">
                  {FREQUENCIES.map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setFrequency(f.id)}
                      className={`rounded-xl border p-3 text-left transition ${
                        frequency === f.id
                          ? "border-lime bg-lime/10"
                          : "border-line bg-surface hover:border-lime/50"
                      }`}
                    >
                      <span className="block text-sm font-semibold text-ink">{f.label}</span>
                      <span className="mt-0.5 block text-[11px] leading-snug text-ink-muted">{f.hint}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <AppPillButton variant="accent" onClick={create} disabled={!canCreate || saving}>
                  {saving ? "Creando…" : "Activar alerta"}
                </AppPillButton>
                <span className="text-[11px] text-ink-muted">
                  Sin spam: solo enviamos cuando hay coincidencias nuevas.
                </span>
              </div>
              {message && (
                <p className={`text-sm ${message.ok ? "text-lime" : "text-clay"}`}>{message.text}</p>
              )}
            </div>
          </AppCard>

          <div>
            <AppSectionTitle
              title="Tus alertas"
              hint="Puedes pausarlas sin borrarlas; se reactivan con un clic."
              action={
                <Link href="/app/oportunidades" className="text-xs font-semibold text-lime underline">
                  Ver oportunidades ahora
                </Link>
              }
            />
            {loading && <p className="text-sm text-ink-muted">Cargando…</p>}
            {!loading && alerts.length === 0 && (
              <div className="rounded-2xl border border-line bg-surface p-8 text-center text-sm text-ink-muted">
                Todavía no tienes alertas. Crea la primera a la izquierda: en menos de un minuto estarás avisado de cada chollo en tu zona.
              </div>
            )}
            <ul className="space-y-3">
              {alerts.map((a) => (
                <li key={a.id} className="rounded-2xl border border-line bg-surface p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className={`h-2 w-2 rounded-full ${a.paused ? "bg-ink-muted/40" : "bg-lime"}`} />
                        <p className="truncate text-sm font-semibold text-ink">{zoneText(a)}</p>
                        <span className="rounded-full border border-line px-2 py-0.5 text-[10px] uppercase tracking-wider text-ink-muted">
                          {a.paused ? "pausada" : a.frequency}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-ink-muted">
                        {a.email} · score ≥ {a.min_score}
                        {a.max_price ? ` · ≤ ${eur(a.max_price)}` : ""}
                        {a.min_sqm ? ` · ≥ ${a.min_sqm} m²` : ""}
                        {a.min_roi ? ` · ROI ≥ ${a.min_roi} %` : ""}
                      </p>
                      <p className="mt-1 text-[11px] text-ink-muted">
                        {a.last_sent_at
                          ? `Último envío: ${new Date(a.last_sent_at).toLocaleDateString("es-ES", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" })}`
                          : "Aún sin envíos: esperando coincidencias"}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <select
                        value={a.frequency}
                        onChange={(e) => changeFrequency(a, e.target.value)}
                        className="rounded-lg border border-line bg-void px-2 py-1 text-xs text-ink"
                      >
                        {FREQUENCIES.map((f) => (
                          <option key={f.id} value={f.id}>
                            {f.label}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() => togglePause(a)}
                        className="rounded-full border border-line px-3 py-1 text-xs font-semibold text-ink transition hover:border-lime hover:text-lime"
                      >
                        {a.paused ? "Reanudar" : "Pausar"}
                      </button>
                      <button
                        type="button"
                        onClick={() => remove(a)}
                        className="rounded-full px-2 py-1 text-xs font-semibold text-ink-muted transition hover:text-clay"
                        aria-label="Borrar alerta"
                      >
                        Borrar
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </AppPageBody>
    </AppPage>
  );
}
