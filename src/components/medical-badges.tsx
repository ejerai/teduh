import { Badge } from "@/components/ui/badge";
import { conditionStatusLabel, scheduleStatusLabel, visitKindLabel } from "@/lib/medical";
import { cn } from "@/lib/utils";
import type { ConditionStatus, ScheduleStatus, VisitKind } from "@/types/medical";

const pill = "rounded-full border-0 px-2.5 font-medium";

const conditionStyle: Record<ConditionStatus, string> = {
  aktif: "bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300",
  terkontrol: "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300",
  sembuh: "bg-zinc-200 text-zinc-600 dark:bg-zinc-500/20 dark:text-zinc-300",
};

const scheduleStyle: Record<ScheduleStatus, string> = {
  terjadwal: "bg-primary/10 text-primary",
  selesai: "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300",
  batal: "bg-zinc-200 text-zinc-600 dark:bg-zinc-500/20 dark:text-zinc-300",
};

export function ConditionStatusBadge({ status }: { status: ConditionStatus }) {
  return (
    <Badge variant="secondary" className={cn(pill, conditionStyle[status])}>
      {conditionStatusLabel[status]}
    </Badge>
  );
}

export function ScheduleStatusBadge({ status }: { status: ScheduleStatus }) {
  return (
    <Badge variant="secondary" className={cn(pill, scheduleStyle[status])}>
      {scheduleStatusLabel[status]}
    </Badge>
  );
}

export function VisitKindBadge({ kind }: { kind: VisitKind }) {
  return (
    <Badge variant="secondary" className={cn(pill, "bg-muted text-muted-foreground")}>
      {visitKindLabel[kind]}
    </Badge>
  );
}
