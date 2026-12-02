/** Clases alineadas con `.ds` / `.ds-light` (no tokens globales oscuros de la app). */
export const leadFormUi = {
  card: "relative rounded-2xl border border-[var(--ds-line-strong)] bg-[var(--ds-surface)] p-6 sm:p-8 text-[var(--ds-fg)]",
  muted: "text-[var(--ds-mute)]",
  label: "block text-sm text-[var(--ds-fg)]",
  control: "mt-1 w-full rounded-lg px-3 py-2 text-sm",
  progressTrack: "h-px w-full bg-[var(--ds-line-strong)]",
  option:
    "flex cursor-pointer items-center gap-3 rounded-xl border p-4 transition",
  optionOn: "border-[var(--ds-accent-line)] bg-[var(--color-lime-300)]/25",
  optionOff: "border-[var(--ds-line)] hover:border-[var(--ds-fg)]",
} as const;