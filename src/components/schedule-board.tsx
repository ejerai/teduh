"use client";

import { useMemo, useState, useTransition } from "react";
import { CalendarClock, Check, Pencil, Plus, Users, X } from "lucide-react";
import { deleteScheduleAction, setScheduleStatusAction } from "@/app/actions/medical";
import { ConfirmDeleteDialog } from "@/components/confirm-delete-dialog";
import { ScheduleDialog } from "@/components/medical-dialogs";
import { ScheduleStatusBadge, VisitKindBadge } from "@/components/medical-badges";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { MedicalSchedule, ScheduleStatus, SchedulePerson } from "@/types/medical";

type Filter = "mendatang" | "lewat" | "semua";

const filters: { value: Filter; label: string }[] = [
  { value: "mendatang", label: "Mendatang" },
  { value: "lewat", label: "Sudah lewat" },
  { value: "semua", label: "Semua" },
];

const WIB = "Asia/Jakarta";

function dayParts(iso: string) {
  const d = new Date(iso);
  return {
    day: new Intl.DateTimeFormat("id-ID", { day: "numeric", timeZone: WIB }).format(d),
    month: new Intl.DateTimeFormat("id-ID", { month: "short", timeZone: WIB }).format(d),
    weekday: new Intl.DateTimeFormat("id-ID", { weekday: "long", timeZone: WIB }).format(d),
    time: new Intl.DateTimeFormat("id-ID", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
      timeZone: WIB,
    })
      .format(d)
      .replace(":", "."),
    year: new Intl.DateTimeFormat("id-ID", { year: "numeric", timeZone: WIB }).format(d),
  };
}

function ScheduleItem({
  schedule,
  residents,
  canEdit,
  overdue,
}: {
  schedule: MedicalSchedule;
  residents: SchedulePerson[];
  canEdit: boolean;
  overdue: boolean;
}) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const p = dayParts(schedule.scheduledAt);
  const muted = schedule.status === "batal";

  function setStatus(status: ScheduleStatus) {
    setError(null);
    startTransition(async () => {
      const r = await setScheduleStatusAction(schedule.id, status);
      if (!r.ok) setError(r.message);
    });
  }

  const names = schedule.participants.slice(0, 3).map((x) => x.fullName);
  const more = schedule.participants.length - names.length;

  return (
    <div
      className={cn(
        "flex gap-4 rounded-3xl border border-border bg-card p-4 shadow-sm @lg:p-5",
        muted && "opacity-60",
      )}
    >
      <div className="flex size-14 shrink-0 flex-col items-center justify-center rounded-2xl bg-primary/10 text-primary">
        <span className="text-xl font-semibold leading-none tabular-nums">{p.day}</span>
        <span className="mt-1 text-[11px] font-medium uppercase tracking-wide">{p.month}</span>
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="break-words text-[15px] font-semibold tracking-tight">{schedule.facility}</h3>
          <VisitKindBadge kind={schedule.kind} />
          <ScheduleStatusBadge status={schedule.status} />
          {overdue && (
            <span className="text-xs font-medium text-amber-700 dark:text-amber-300">
              Lewat jadwal, belum ditandai selesai
            </span>
          )}
        </div>

        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <CalendarClock className="size-4" />
            {p.weekday}, {p.time} WIB
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Users className="size-4" />
            {schedule.participants.length} penghuni
          </span>
        </div>

        <p className="mt-2 break-words text-sm text-muted-foreground">
          Peserta: {names.join(", ")}
          {more > 0 && ` dan ${more} lainnya`}
        </p>

        {schedule.notes && <p className="mt-2 text-sm">{schedule.notes}</p>}
        {error && <p className="mt-2 text-sm text-destructive">{error}</p>}

        {canEdit && (
          <div className="mt-3 flex flex-wrap items-center gap-2">
            {schedule.status === "terjadwal" && (
              <>
                <Button
                  type="button"
                  variant="secondary"
                  disabled={pending}
                  onClick={() => setStatus("selesai")}
                  className="h-9 rounded-xl px-3"
                >
                  <Check className="size-4" />
                  Tandai selesai
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  disabled={pending}
                  onClick={() => setStatus("batal")}
                  className="h-9 rounded-xl px-3"
                >
                  <X className="size-4" />
                  Batalkan
                </Button>
              </>
            )}
            {schedule.status !== "terjadwal" && (
              <Button
                type="button"
                variant="ghost"
                disabled={pending}
                onClick={() => setStatus("terjadwal")}
                className="h-9 rounded-xl px-3"
              >
                Jadwalkan ulang
              </Button>
            )}
            <ScheduleDialog
              schedule={schedule}
              residents={residents}
              trigger={
                <Button type="button" variant="ghost" size="icon-sm" aria-label="Ubah jadwal">
                  <Pencil className="size-4" />
                </Button>
              }
            />
            <ConfirmDeleteDialog
              title="Hapus jadwal?"
              description={`Jadwal di ${schedule.facility} pada ${p.day} ${p.month} ${p.year} akan dihapus.`}
              onConfirm={() => deleteScheduleAction(schedule.id)}
            />
          </div>
        )}
      </div>
    </div>
  );
}

export function ScheduleBoard({
  schedules,
  residents,
  canEdit,
}: {
  schedules: MedicalSchedule[];
  residents: SchedulePerson[];
  canEdit: boolean;
}) {
  const [filter, setFilter] = useState<Filter>("mendatang");

  const { upcoming, past } = useMemo(
    () => ({
      upcoming: schedules.filter((s) => s.upcoming),
      past: schedules.filter((s) => !s.upcoming).reverse(),
    }),
    [schedules],
  );

  const list = filter === "mendatang" ? upcoming : filter === "lewat" ? past : [...upcoming, ...past];

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 @2xl:flex-row @2xl:items-center @2xl:justify-between">
        <div className="inline-flex max-w-full overflow-x-auto rounded-2xl bg-muted p-1">
          {filters.map((f) => (
            <button
              key={f.value}
              onClick={() => setFilter(f.value)}
              className={cn(
                "whitespace-nowrap rounded-xl px-3.5 py-1.5 text-sm font-medium transition-all",
                filter === f.value ? "bg-card shadow-sm" : "text-foreground/60 hover:text-foreground",
              )}
            >
              {f.label}
            </button>
          ))}
        </div>

        {canEdit && (
          <ScheduleDialog
            residents={residents}
            trigger={
              <Button type="button" className="h-10 rounded-full px-5">
                <Plus className="size-4" />
                Tambah jadwal
              </Button>
            }
          />
        )}
      </div>

      <div className="space-y-3">
        {list.map((s) => (
          <ScheduleItem
            key={s.id}
            schedule={s}
            residents={residents}
            canEdit={canEdit}
            overdue={s.status === "terjadwal" && !upcoming.includes(s)}
          />
        ))}
        {list.length === 0 && (
          <p className="rounded-3xl bg-card py-10 text-center text-sm text-muted-foreground shadow-sm ring-1 ring-border">
            {filter === "mendatang" ? "Belum ada jadwal mendatang." : "Tidak ada jadwal."}
          </p>
        )}
      </div>
    </div>
  );
}
