"use client";

import {
  CalcSection,
  fmtEuro,
  Line,
  ResultCard,
  TaxSummaryBox,
} from "@/components/calculator/calc-ui";
import { RangeField } from "@/components/ui/RangeField";
import { ITP_BY_CCAA, DEFAULT_ITP_PCT } from "@/lib/marketing/itp";
import {
  calculateAirbnbPro,
  calculateBuyToLetPro,
  calculateFlip,
  type CalculatorMode,
} from "@pi/roi-engine";
import { useMemo, useRef, useState } from "react";

const MODES: { id: CalculatorMode; label: string }[] = [
  { id: "buy_to_rent", label: "Compra para alquilar" },
  { id: "airbnb", label: "Alquiler turístico" },
  { id: "flip", label: "Flipping" },
];

const CCAA_OPTIONS = [...ITP_BY_CCAA].sort((a, b) => a.ccaa.localeCompare(b.ccaa, "es"));

/** CCAA preseleccionada cuando no viene `?ccaa=` ni el inmueble aporta otra. */
export const DEFAULT_CCAA = "Comunidad de Madrid";

function normKey(s: string): string {
  return s
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

const CCAA_ALIASES: Record<string, string> = {
  madrid: "Comunidad de Madrid",
  "comunidad de madrid": "Comunidad de Madrid",
  cataluna: "Cataluña",
  catalunya: "Cataluña",
  andalucia: "Andalucía",
  canarias: "Canarias",
  "comunidad valenciana": "Comunitat Valenciana",
  "comunitat valenciana": "Comunitat Valenciana",
  valencia: "Comunitat Valenciana",
  "pais vasco": "País Vasco",
  euskadi: "País Vasco",
  "illes balears": "Illes Balears",
  baleares: "Illes Balears",
  "islas baleares": "Illes Balears",
  navarra: "Comunidad Foral de Navarra",
  "comunidad foral de navarra": "Comunidad Foral de Navarra",
  "la rioja": "La Rioja",
  "castilla la mancha": "Castilla-La Mancha",
  "castilla y leon": "Castilla y León",
  aragon: "Aragón",
  extremadura: "Extremadura",
  galicia: "Galicia",
  asturias: "Principado de Asturias",
  "principado de asturias": "Principado de Asturias",
  cantabria: "Cantabria",
  murcia: "Región de Murcia",
  "region de murcia": "Región de Murcia",
  ceuta: "Ceuta",
  melilla: "Melilla",
};

/** Nombre canónico de ITP_BY_CCAA para `name` (acepta nombre, slug o alias sin acentos). */
export function resolveCcaaName(name: string | null | undefined): string | null {
  if (!name) return null;
  const key = normKey(name);
  if (!key) return null;
  const direct = ITP_BY_CCAA.find((r) => normKey(r.ccaa) === key || normKey(r.slug) === key);
  if (direct) return direct.ccaa;
  const alias = CCAA_ALIASES[key];
  return alias && ITP_BY_CCAA.some((r) => r.ccaa === alias) ? alias : null;
}

export function itpPctForCcaaName(name: string | null | undefined): number | null {
  const canonical = resolveCcaaName(name);
  if (!canonical) return null;
  return ITP_BY_CCAA.find((r) => r.ccaa === canonical)?.pct ?? null;
}

export function RoiCalculatorApp({
  initialPurchasePrice,
  initialMonthlyRent,
  initialCcaa,
}: {
  initialPurchasePrice?: number;
  initialMonthlyRent?: number;
  initialCcaa?: string;
} = {}) {
  const printRef = useRef<HTMLDivElement>(null);
  const [mode, setMode] = useState<CalculatorMode>("buy_to_rent");

  // Preselección: la CCAA del inmueble (`?ccaa=`) si es válida; si no, la CCAA por defecto.
  const resolvedInitialCcaa = resolveCcaaName(initialCcaa) ?? DEFAULT_CCAA;

  const [ccaa, setCcaa] = useState<string>(resolvedInitialCcaa);
  const [purchasePrice, setPurchasePrice] = useState(initialPurchasePrice ?? 230_000);
  const [itpPct, setItpPct] = useState(
    itpPctForCcaaName(resolvedInitialCcaa) ?? DEFAULT_ITP_PCT
  );

  const resetItpForCcaa = () => {
    const pct = itpPctForCcaaName(ccaa);
    if (pct != null) setItpPct(pct);
  };

  const onCcaaChange = (name: string) => {
    setCcaa(name);
    const pct = itpPctForCcaaName(name);
    if (pct != null) setItpPct(pct);
  };
  const [ajdPct, setAjdPct] = useState(0);
  const [renovation, setRenovation] = useState(0);

  const [monthlyRent, setMonthlyRent] = useState(initialMonthlyRent ?? 900);
  const [occupancyPct, setOccupancyPct] = useState(100);

  const [pricePerNight, setPricePerNight] = useState(100);
  const [avgStayNights, setAvgStayNights] = useState(3);
  const [cleaningPerStay, setCleaningPerStay] = useState(40);
  const [platformCommissionPct, setPlatformCommissionPct] = useState(15);
  const [managementCommissionPct, setManagementCommissionPct] = useState(0);
  const [suppliesMonthly, setSuppliesMonthly] = useState(150);
  const [furnishing, setFurnishing] = useState(8000);

  const [sqm, setSqm] = useState(80);
  const [renovationCostPerSqm, setRenovationCostPerSqm] = useState(500);
  const [transactionCostsPct, setTransactionCostsPct] = useState(10);
  const [expectedSalePrice, setExpectedSalePrice] = useState(380_000);

  const [leverage, setLeverage] = useState(true);
  const [downPaymentPct, setDownPaymentPct] = useState(20);
  const [mortgageYears, setMortgageYears] = useState(30);
  const [mortgageRatePct, setMortgageRatePct] = useState(2);
  const [ibiRatePct, setIbiRatePct] = useState(0.84);
  const [cadastralValuePct, setCadastralValuePct] = useState(50);
  const [monthlyOpex, setMonthlyOpex] = useState(100);

  const itpAmount = purchasePrice * (itpPct / 100);
  const ajdAmount = purchasePrice * (ajdPct / 100);
  const totalPurchaseTax = itpAmount + ajdAmount;
  const totalTaxPct = purchasePrice > 0 ? (totalPurchaseTax / purchasePrice) * 100 : 0;
  const downPaymentEuro = purchasePrice * (downPaymentPct / 100);

  const setDownFromEuro = (euro: number) => {
    if (purchasePrice <= 0) return;
    setDownPaymentPct(Math.min(100, Math.max(0, (euro / purchasePrice) * 100)));
  };

  const rentalBase = useMemo(
    () => ({
      purchasePrice,
      itpPct,
      ajdPct,
      renovation,
      monthlyRent,
      occupancyPct,
      leverage,
      downPaymentPct,
      mortgageYears,
      mortgageRatePct,
      ibiRatePct,
      cadastralValuePct,
      monthlyOpex,
      furnishing: mode === "airbnb" ? furnishing : 0,
    }),
    [
      purchasePrice,
      itpPct,
      ajdPct,
      renovation,
      monthlyRent,
      occupancyPct,
      leverage,
      downPaymentPct,
      mortgageYears,
      mortgageRatePct,
      ibiRatePct,
      cadastralValuePct,
      monthlyOpex,
      furnishing,
      mode,
    ]
  );

  const btlResult = useMemo(
    () => (mode === "buy_to_rent" ? calculateBuyToLetPro(rentalBase) : null),
    [mode, rentalBase]
  );

  const airbnbResult = useMemo(
    () =>
      mode === "airbnb"
        ? calculateAirbnbPro({
            ...rentalBase,
            pricePerNight,
            avgStayNights,
            cleaningPerStay,
            platformCommissionPct,
            managementCommissionPct,
            suppliesMonthly,
            furnishing,
          })
        : null,
    [
      mode,
      rentalBase,
      pricePerNight,
      avgStayNights,
      cleaningPerStay,
      platformCommissionPct,
      managementCommissionPct,
      suppliesMonthly,
      furnishing,
    ]
  );

  const flipResult = useMemo(
    () =>
      mode === "flip"
        ? calculateFlip({
            purchasePrice,
            sqm,
            renovationCostPerSqm,
            transactionCostsPct,
            expectedSalePrice,
          })
        : null,
    [mode, purchasePrice, sqm, renovationCostPerSqm, transactionCostsPct, expectedSalePrice]
  );

  const rental = btlResult ?? airbnbResult;

  function downloadPdf() {
    window.print();
  }

  return (
    <div className="flex h-full min-h-0 flex-1 flex-col overflow-hidden bg-void">
      <div className="flex shrink-0 items-center justify-between border-b border-line bg-deep px-4 py-3 md:px-6">
        <div>
          <h1 className="text-lg font-extrabold tracking-tight text-ink">Calculadora ROI</h1>
          <p className="text-xs text-ink-muted">Financiación, cash flow y patrimonio — España</p>
        </div>
        <button
          type="button"
          onClick={downloadPdf}
          className="rounded-full border border-line px-3 py-1.5 text-xs font-semibold text-ink transition hover:border-lime/50 hover:text-lime print:hidden"
        >
          Descargar PDF
        </button>
      </div>

      <div
        ref={printRef}
        id="roi-calculator-print"
        className="grid min-h-0 flex-1 grid-cols-1 gap-0 overflow-hidden lg:grid-cols-2"
      >
        <div className="min-h-0 overflow-y-auto border-r border-line bg-deep p-4 md:p-6">
          <CalcSection title="Modo de calculadora">
            <div className="flex flex-wrap gap-2">
              {MODES.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setMode(m.id)}
                  className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                    mode === m.id
                      ? "bg-lime text-lime-ink"
                      : "border border-line text-ink-muted hover:border-lime/40 hover:text-ink"
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
            <p className="text-xs text-ink-muted">País: España · Moneda: EUR (€)</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                className="rounded-full border border-line px-3 py-1 text-[11px] font-semibold text-ink-muted hover:border-lime/40 hover:text-ink"
                onClick={() => {
                  setPurchasePrice(180_000);
                  setMonthlyRent(850);
                  resetItpForCcaa();
                  setDownPaymentPct(20);
                  setMortgageRatePct(2.2);
                }}
              >
                Alquiler clásico ~180 k€
              </button>
              <button
                type="button"
                className="rounded-full border border-line px-3 py-1 text-[11px] font-semibold text-ink-muted hover:border-lime/40 hover:text-ink"
                onClick={() => {
                  setPurchasePrice(320_000);
                  setMonthlyRent(1_350);
                  resetItpForCcaa();
                  setDownPaymentPct(25);
                }}
              >
                Ciudad ~320 k€
              </button>
              <button
                type="button"
                className="rounded-full border border-line px-3 py-1 text-[11px] font-semibold text-ink-muted hover:border-lime/40 hover:text-ink"
                onClick={() => {
                  setMode("airbnb");
                  setPurchasePrice(240_000);
                  setPricePerNight(95);
                  setOccupancyPct(72);
                  setFurnishing(12_000);
                }}
              >
                Airbnb costa
              </button>
              <a
                href="/app/explorar?pmax=200000&roi=5&sort=roi_desc"
                className="rounded-full bg-lime px-3 py-1 text-[11px] font-bold text-lime-ink"
              >
                Explorar ≤200 k · ROI 5%+
              </a>
            </div>
          </CalcSection>

          <CalcSection title="Precio de la propiedad">
            <RangeField
              label="Precio de compra"
              value={purchasePrice}
              min={0}
              max={5_000_000}
              step={5000}
              suffix="€"
              onChange={setPurchasePrice}
            />
          </CalcSection>

          {mode !== "flip" && (
            <CalcSection title="Impuestos de compra">
              <label className="mb-3 block text-xs text-ink-muted" data-testid="ccaa-selector">
                Comunidad autónoma
                <select
                  aria-label="Comunidad autónoma"
                  value={ccaa}
                  onChange={(e) => onCcaaChange(e.target.value)}
                  className="mt-1 w-full px-2.5 py-1.5 text-sm"
                >
                  <option value="" disabled>
                    Selecciona la comunidad (ITP orientativo)
                  </option>
                  {CCAA_OPTIONS.map((r) => (
                    <option key={r.ccaa} value={r.ccaa}>
                      {r.ccaa} — {r.pct} %
                    </option>
                  ))}
                </select>
              </label>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="text-xs text-ink-muted">
                  ITP (%)
                  <input
                    type="number"
                    step={0.1}
                    value={itpPct}
                    onChange={(e) => setItpPct(Number(e.target.value))}
                    className="mt-1 w-full px-2.5 py-1.5 text-sm"
                  />
                  <span className="text-ink-muted">= {fmtEuro(itpAmount)} €</span>
                </label>
                <label className="text-xs text-ink-muted">
                  AJD (%)
                  <input
                    type="number"
                    step={0.1}
                    value={ajdPct}
                    onChange={(e) => setAjdPct(Number(e.target.value))}
                    className="mt-1 w-full px-2.5 py-1.5 text-sm"
                  />
                  <span className="text-ink-muted">= {fmtEuro(ajdAmount)} €</span>
                </label>
              </div>
              <RangeField label="ITP" value={itpPct} min={0} max={15} step={0.1} suffix="%" onChange={setItpPct} />
              <RangeField label="AJD" value={ajdPct} min={0} max={3} step={0.1} suffix="%" onChange={setAjdPct} />
              <TaxSummaryBox total={totalPurchaseTax} pct={totalTaxPct} price={purchasePrice} />
            </CalcSection>
          )}

          {mode === "buy_to_rent" && (
            <CalcSection title="Alquiler">
              <RangeField
                label="Alquiler mensual estimado"
                value={monthlyRent}
                min={300}
                max={5000}
                step={25}
                suffix="€"
                onChange={setMonthlyRent}
              />
              <RangeField
                label="Tasa de ocupación"
                value={occupancyPct}
                min={50}
                max={100}
                step={1}
                suffix="%"
                hint="80 % ≈ 2,4 meses/año vacío."
                onChange={setOccupancyPct}
              />
            </CalcSection>
          )}

          {mode === "airbnb" && (
            <CalcSection title="Alquiler turístico">
              <RangeField label="Precio por noche" value={pricePerNight} min={30} max={600} step={5} suffix="€" onChange={setPricePerNight} />
              <RangeField label="Ocupación" value={occupancyPct} min={10} max={90} step={1} suffix="%" onChange={setOccupancyPct} />
              <label className="block text-xs text-ink-muted">
                Estancia media (noches)
                <input type="number" value={avgStayNights} onChange={(e) => setAvgStayNights(Number(e.target.value))} className="mt-1 w-full px-2.5 py-1.5 text-sm" />
              </label>
              <RangeField label="Limpieza por estancia" value={cleaningPerStay} min={0} max={150} step={5} suffix="€" onChange={setCleaningPerStay} />
              <RangeField label="Comisión plataforma" value={platformCommissionPct} min={0} max={25} step={1} suffix="%" onChange={setPlatformCommissionPct} />
              <RangeField label="Comisión gestión" value={managementCommissionPct} min={0} max={30} step={1} suffix="%" onChange={setManagementCommissionPct} />
              <RangeField label="Suministros mensuales" value={suppliesMonthly} min={0} max={500} step={10} suffix="€" onChange={setSuppliesMonthly} />
              <RangeField label="Amueblamiento" value={furnishing} min={0} max={50_000} step={500} suffix="€" onChange={setFurnishing} />
            </CalcSection>
          )}

          {mode === "flip" && (
            <CalcSection title="Reforma y venta">
              <RangeField label="Tamaño" value={sqm} min={20} max={500} step={5} suffix=" m²" onChange={setSqm} />
              <RangeField label="Coste reforma / m²" value={renovationCostPerSqm} min={0} max={3000} step={50} suffix="€" onChange={setRenovationCostPerSqm} />
              <p className="text-xs text-ink-muted">= {fmtEuro(sqm * renovationCostPerSqm)} € reforma</p>
              <RangeField label="Costes transacción" value={transactionCostsPct} min={0} max={20} step={0.5} suffix="%" onChange={setTransactionCostsPct} />
              <RangeField label="Precio venta esperado" value={expectedSalePrice} min={0} max={5_000_000} step={5000} suffix="€" onChange={setExpectedSalePrice} />
            </CalcSection>
          )}

          {mode !== "flip" && (
            <>
              <CalcSection title="Reforma estimada">
                <RangeField label="Reforma" value={renovation} min={0} max={100_000} step={1000} suffix="€" onChange={setRenovation} />
              </CalcSection>

              <CalcSection title="Apalancamiento">
                <label className="flex items-center justify-between rounded-lg border p-3 text-sm">
                  Usar hipoteca
                  <input type="checkbox" checked={leverage} onChange={(e) => setLeverage(e.target.checked)} className="h-4 w-4 accent-[var(--t-lime)]" />
                </label>
                {!leverage && (
                  <p className="text-xs text-ink-muted">ROI sobre efectivo (entrada + impuestos).</p>
                )}
                <RangeField label="Entrada (%)" value={downPaymentPct} min={10} max={90} step={1} suffix="%" onChange={setDownPaymentPct} />
                <label className="text-xs text-ink-muted">
                  Entrada (€)
                  <input
                    type="number"
                    value={Math.round(downPaymentEuro)}
                    onChange={(e) => setDownFromEuro(Number(e.target.value))}
                    className="mt-1 w-full px-2.5 py-1.5 text-sm"
                  />
                </label>
                <RangeField label="Plazo hipoteca" value={mortgageYears} min={5} max={40} step={1} suffix=" años" onChange={setMortgageYears} />
                <RangeField label="Tipo interés" value={mortgageRatePct} min={1} max={10} step={0.1} suffix="%" onChange={setMortgageRatePct} />
              </CalcSection>

              <CalcSection title="Impuestos anuales (IBI)">
                <RangeField label="IBI (% valor catastral)" value={ibiRatePct} min={0} max={2} step={0.01} suffix="%" onChange={setIbiRatePct} />
                <RangeField label="% valor catastral vs precio" value={cadastralValuePct} min={20} max={100} step={5} suffix="%" onChange={setCadastralValuePct} />
                <p className="text-[11px] text-ink-muted">
                  El IBI grava el valor catastral (suele ser inferior al de mercado). Titular a 1 de enero.
                </p>
              </CalcSection>

              <CalcSection title="Gastos operativos">
                <RangeField label="Gastos mensuales" value={monthlyOpex} min={0} max={1000} step={10} suffix="€" onChange={setMonthlyOpex} />
              </CalcSection>
            </>
          )}
        </div>

        <div className="min-h-0 overflow-y-auto p-4 md:p-6">
          <h2 className="mb-4 text-[11px] font-bold uppercase tracking-[0.14em] text-ink-muted">Resultados</h2>

          {flipResult && (
            <div className="space-y-4">
              <ResultCard
                accent="neutral"
                title="Inversión inicial total"
                headline={`${fmtEuro(flipResult.totalInitialInvestment)} €`}
              >
                <Line label="Precio propiedad" value={`${fmtEuro(purchasePrice)} €`} />
                <Line label={`Reforma (${sqm} m²)`} value={`${fmtEuro(flipResult.renovationTotal)} €`} />
                <Line label="Transacción" value={`${fmtEuro(flipResult.transactionCosts)} €`} />
              </ResultCard>
              <ResultCard accent="green" title="Precio venta esperado" headline={`${fmtEuro(flipResult.expectedSalePrice)} €`}>
                <Line label="Beneficio" value={`+${fmtEuro(flipResult.profit)} €`} tone="pos" />
              </ResultCard>
              <p className="rounded-xl border border-line bg-surface p-4 text-sm text-ink-muted">
                Fórmula: (precio venta − inversión total) / inversión total ={" "}
                <strong>{flipResult.flipRoiPct.toFixed(2)} %</strong>
              </p>
            </div>
          )}

          {rental && (
            <div className="space-y-4">
              <ResultCard
                accent="neutral"
                title="Inversión inicial total"
                headline={`${fmtEuro(rental.totalInitialInvestment)} €`}
              >
                <Line label="Precio propiedad" value={`${fmtEuro(purchasePrice)} €`} />
                <Line label="Entrada inicial" value={`${fmtEuro(rental.downPayment)} €`} />
                <Line label={`Impuestos (${totalTaxPct.toFixed(1)} %)`} value={`${fmtEuro(rental.totalPurchaseTax)} €`} />
                <Line
                  label="Cierre (notaría, registro, gestoría)"
                  value={`${fmtEuro(rental.closingCosts)} €`}
                  sub="Estimación habitual: 1 % + 300 € (igual que la ficha)"
                />
                {rental.mode === "airbnb" && furnishing > 0 && (
                  <Line label="Amueblamiento" value={`${fmtEuro(furnishing)} €`} />
                )}
                {renovation > 0 && <Line label="Reforma" value={`${fmtEuro(renovation)} €`} />}
                {leverage && <Line label="Préstamo" value={`${fmtEuro(rental.loanAmount)} €`} />}
              </ResultCard>

              <ResultCard
                accent="green"
                title="Flujo de caja"
                headline={`${rental.netMonthlyCashFlow >= 0 ? "+" : ""}${fmtEuro(rental.netMonthlyCashFlow)} €/mes`}
                sub="Lo que entra en tu cuenta cada mes"
              >
                {rental.mode === "airbnb" && airbnbResult && (
                  <>
                    <Line
                      label={`Ingresos Airbnb (${airbnbResult.nightsPerMonth.toFixed(1)} noches)`}
                      value={`+${fmtEuro(airbnbResult.grossMonthlyAirbnb)} €`}
                      tone="pos"
                    />
                    <Line label="Comisión plataforma" value={`−${fmtEuro(airbnbResult.platformFeeMonthly)} €`} tone="neg" />
                    <Line label={`Limpieza (${airbnbResult.staysPerMonth.toFixed(1)} est.)`} value={`−${fmtEuro(airbnbResult.cleaningMonthly)} €`} tone="neg" />
                    <Line label="Suministros" value={`−${fmtEuro(airbnbResult.suppliesMonthly)} €`} tone="neg" />
                  </>
                )}
                {rental.mode === "buy_to_rent" && (
                  <Line
                    label={`Alquiler efectivo (${occupancyPct} % occ.)`}
                    value={`+${fmtEuro(rental.effectiveMonthlyRent)} €`}
                    tone="pos"
                  />
                )}
                {leverage && rental.mortgage.monthlyPayment > 0 && (
                  <Line
                    label="Cuota hipotecaria (P+I)"
                    value={`−${fmtEuro(rental.mortgage.monthlyPayment)} €`}
                    tone="neg"
                    sub={
                      <>
                        <div>Intereses (coste real): {fmtEuro(rental.mortgage.monthlyInterest)} €</div>
                        <div>Capital (patrimonio): {fmtEuro(rental.mortgage.monthlyPrincipal)} €</div>
                      </>
                    }
                  />
                )}
                <Line label="Gastos operativos" value={`−${fmtEuro(monthlyOpex)} €`} tone="neg" />
                <Line label="IBI (mensual)" value={`−${fmtEuro(rental.ibiMonthly)} €`} tone="neg" />
                <Line
                  label="Flujo mensual neto"
                  value={`${rental.netMonthlyCashFlow >= 0 ? "+" : ""}${fmtEuro(rental.netMonthlyCashFlow)} €`}
                  tone={rental.netMonthlyCashFlow >= 0 ? "pos" : "neg"}
                />
              </ResultCard>

              <ResultCard
                accent="blue"
                title="ROI sobre capital"
                headline={`${rental.roiOnEquityPct.toFixed(2)} %`}
                sub="Rentabilidad sobre tu dinero invertido (sin amortizar capital como gasto)"
              >
                <Line label="Ingresos anuales netos" value={`+${fmtEuro(rental.annualEffectiveRent)} €`} tone="pos" />
                <Line label="Intereses anuales" value={`−${fmtEuro(rental.mortgage.annualInterest)} €`} tone="neg" />
                <Line label="Gastos operativos anuales" value={`−${fmtEuro(rental.annualOpex)} €`} tone="neg" />
                <Line label="Rentabilidad neta anual" value={`+${fmtEuro(rental.netAnnualProfit)} €`} tone="pos" />
                <Line label="Capital invertido" value={`${fmtEuro(rental.totalInitialInvestment)} €`} />
              </ResultCard>

              <ResultCard
                accent="purple"
                title="Creación de patrimonio anual"
                headline={`+${fmtEuro(rental.annualWealthCreation)} €/año`}
                sub={`≈ ${fmtEuro(rental.monthlyWealthCreation)} €/mes`}
              >
                <Line label="Flujo de caja anual (×12)" value={`+${fmtEuro(rental.netMonthlyCashFlow * 12)} €`} tone="pos" />
                <Line label="Capital amortizado" value={`+${fmtEuro(rental.mortgage.annualPrincipal)} €`} tone="pos" />
                <Line label="Patrimonio total generado" value={`+${fmtEuro(rental.annualWealthCreation)} €`} tone="pos" />
              </ResultCard>
            </div>
          )}

          <p className="mt-6 text-[10px] leading-relaxed text-ink-muted/70">
            Estimaciones orientativas según los parámetros introducidos. Los rendimientos reales dependen del
            mercado, vacancia, fiscalidad personal y condiciones de financiación. Consulta con asesores
            financieros e inmobiliarios antes de invertir.
          </p>
        </div>
      </div>
    </div>
  );
}


