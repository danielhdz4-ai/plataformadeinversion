import Link from "next/link";
import { AppPage, AppPageBody, AppPageHeader, AppPillButton } from "@/components/ui/AppPage";
import { MetricCard } from "@/components/ui/MetricCard";

const STEPS = [
  {
    n: "01",
    title: "Elige la zona",
    body: "CP, barrio o un clic en el mapa. El radio del área decide cuánto inventario entra en el análisis.",
  },
  {
    n: "02",
    title: "Define la estrategia",
    body: "Buy-to-let, entrada en efectivo o rango de precio. Sin dibujar polígonos ni configuraciones raras.",
  },
  {
    n: "03",
    title: "Recibe el ranking",
    body: "ROI bruto y neto, coste real de compra, descuento frente a valoración notarial y score del radar.",
  },
];

const OPERATIONS = [
  { title: "Buy-to-let", body: "Alquiler estimado vs. precio. ROI bruto, neto y cash-on-cash con hipoteca." },
  { title: "Entrada mínima", body: "Ordena por capital necesario: entrada + impuestos + gastos reales." },
  { title: "Rango de precio", body: "Filtra el inventario por precio de compra y filtra el resto a mano." },
];

export default function ScanIndexPage() {
  return (
    <AppPage>
      <AppPageHeader
        kicker="Scan"
        title="Encuentra inmuebles que generan dinero"
        description="Escanea cualquier barrio de España. Calculamos ROI, financiación y descuento frente a valoración sobre inventario real de portales."
        actions={
          <AppPillButton href="/app/scan/nuevo" variant="accent">
            Nuevo scan →
          </AppPillButton>
        }
      />
      <AppPageBody wide>
        <div className="space-y-8">
          <div className="grid gap-2.5 sm:grid-cols-3">
            <MetricCard label="Cobertura" value="España" sub="Portales con scraping activo" size="sm" />
            <MetricCard label="Modelo" value="Buy-to-let" sub="Con ITP y gastos de compra" deltaTone="good" size="sm" />
            <MetricCard label="Ranking" value="Score" unit="0–100" sub="Descuento, rentabilidad y frescura" size="sm" />
          </div>

          <section>
            <h2 className="mb-3 text-lg font-bold tracking-tight text-ink">Tres pasos</h2>
            <div className="grid gap-3 sm:grid-cols-3">
              {STEPS.map((s) => (
                <div key={s.n} className="brasa-card p-4">
                  <p className="text-[11px] font-bold tabular-nums tracking-[0.16em] text-lime">{s.n}</p>
                  <p className="mt-1 text-sm font-semibold text-ink">{s.title}</p>
                  <p className="mt-1 text-xs leading-relaxed text-ink-muted">{s.body}</p>
                </div>
              ))}
            </div>
          </section>

          <section>
            <h2 className="mb-3 text-lg font-bold tracking-tight text-ink">Estrategias</h2>
            <div className="grid gap-3 sm:grid-cols-3">
              {OPERATIONS.map((o) => (
                <div key={o.title} className="brasa-card p-4">
                  <p className="text-sm font-semibold text-ink">{o.title}</p>
                  <p className="mt-1 text-xs leading-relaxed text-ink-muted">{o.body}</p>
                </div>
              ))}
            </div>
          </section>

          <div className="brasa-card flex flex-wrap items-center justify-between gap-4 p-5">
            <div>
              <p className="text-sm font-semibold text-ink">¿Ya tienes un scan hecho?</p>
              <p className="mt-0.5 text-xs text-ink-muted">
                Abre Oportunidades para ver el inventario marcado por el radar en cualquier zona.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <AppPillButton href="/app/scan/nuevo" variant="accent">
                Empezar scan
              </AppPillButton>
              <AppPillButton href="/app/oportunidades">Ver oportunidades</AppPillButton>
            </div>
          </div>

          <p className="text-center text-[11px] text-ink-muted">
            ¿Prefieres buscar a mano? <Link href="/app/explorar" className="font-semibold text-lime underline underline-offset-4">Explorar el mapa</Link>
          </p>
        </div>
      </AppPageBody>
    </AppPage>
  );
}
