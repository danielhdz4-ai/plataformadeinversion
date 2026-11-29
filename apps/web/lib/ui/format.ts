const eur = new Intl.NumberFormat("es-ES", {
  style: "currency",
  currency: "EUR",
  maximumFractionDigits: 0,
});
const int = new Intl.NumberFormat("es-ES", { maximumFractionDigits: 0 });
const dec1 = new Intl.NumberFormat("es-ES", { minimumFractionDigits: 1, maximumFractionDigits: 1 });

export function formatEur(value: number | null | undefined): string | null {
  return value == null || !Number.isFinite(value) ? null : eur.format(value);
}

export function formatInt(value: number | null | undefined): string | null {
  return value == null || !Number.isFinite(value) ? null : int.format(value);
}

export function formatPct(value: number | null | undefined, opts: { signed?: boolean } = {}): string | null {
  if (value == null || !Number.isFinite(value)) return null;
  const sign = opts.signed && value > 0 ? "+" : value < 0 ? "−" : "";
  return `${sign}${dec1.format(Math.abs(value))} %`;
}

export function formatDaysAgo(days: number | null | undefined): string | null {
  if (days == null || !Number.isFinite(days) || days < 0) return null;
  if (days < 1) return "hoy";
  const d = Math.floor(days);
  return d === 1 ? "hace 1 día" : `hace ${d} días`;
}
