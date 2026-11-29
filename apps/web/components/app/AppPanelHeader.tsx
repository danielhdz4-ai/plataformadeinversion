export function AppPanelHeader({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="border-b border-line bg-surface px-4 py-3">
      <h1 className="text-xl font-bold tracking-tight text-ink">{title}</h1>
      {subtitle && <p className="text-xs text-ink-muted">{subtitle}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}
