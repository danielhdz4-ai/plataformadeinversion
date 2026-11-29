export function Badge({
  children,
  tone = "neutral",
}: {
  children: React.ReactNode;
  tone?: "neutral" | "success" | "warn" | "info";
}) {
  const tones = {
    neutral: "border-line bg-surface text-ink",
    success: "border-lime bg-raised text-white",
    warn: "border-line bg-raised text-ink",
    info: "border-line bg-deep text-ink",
  };
  return (
    <span className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium ${tones[tone]}`}>
      {children}
    </span>
  );
}
