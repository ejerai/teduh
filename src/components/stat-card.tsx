import type { LucideIcon } from "lucide-react";

export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
}: {
  label: string;
  value: number | string;
  hint: string;
  icon: LucideIcon;
}) {
  return (
    <div className="@container relative min-w-0 rounded-3xl border border-border bg-card p-4 shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md sm:p-5">
      <div className="absolute right-3 top-3 flex size-9 items-center justify-center rounded-2xl bg-primary/10 text-primary sm:right-4 sm:top-4">
        <Icon className="size-[18px]" />
      </div>
      <p className="truncate pr-11 text-[13px] font-medium text-muted-foreground @[13rem]:text-sm">{label}</p>
      <p className="mt-2 text-[clamp(1.875rem,14cqw,2.75rem)] font-semibold leading-none tabular-nums tracking-tight">
        {value}
      </p>
      <p className="mt-1.5 truncate text-xs text-muted-foreground">{hint}</p>
    </div>
  );
}
