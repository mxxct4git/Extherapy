export function DetailValue({ label, children, className = "" }: { label: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={className}>
      <p className="text-xs font-medium text-foreground/40">{label}</p>
      <div className="mt-1.5 text-sm leading-6 text-dark">{children || "—"}</div>
    </div>
  );
}
