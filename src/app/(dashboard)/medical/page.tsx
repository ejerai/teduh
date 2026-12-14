import Link from "next/link";
import { CalendarClock, ClipboardCheck, HeartPulse, Stethoscope } from "lucide-react";
import { ScheduleBoard } from "@/components/schedule-board";
import { StatCard } from "@/components/stat-card";
import { formatDate } from "@/lib/format";
import {
  bloodPressureText,
  bloodPressureTone,
  bloodSugarTone,
  toneClass,
} from "@/lib/medical";
import {
  getMedicalSummary,
  getRecentCheckups,
  getResidentOptions,
  getSchedules,
} from "@/lib/medical-data";
import { getSession } from "@/lib/session";
import { cn } from "@/lib/utils";

function Panel({
  title,
  description,
  className,
  children,
}: {
  title: string;
  description?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <section className={cn("rounded-3xl border border-border bg-card p-5 shadow-sm @lg:p-6", className)}>
      <h2 className="text-base font-semibold tracking-tight">{title}</h2>
      {description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}
      <div className="mt-5">{children}</div>
    </section>
  );
}

export default async function MedicalPage() {
  const [summary, schedules, recent, residents, user] = await Promise.all([
    getMedicalSummary(),
    getSchedules(),
    getRecentCheckups(6),
    getResidentOptions(),
    getSession(),
  ]);
  const canEdit = !!user && user.role !== "pengasuh";
  const maxCount = Math.max(1, ...summary.topConditions.map((c) => c.count));

  return (
    <div className="mx-auto w-full max-w-[1600px]">
      <h1 className="text-2xl font-semibold tracking-tight @lg:text-3xl">Medis</h1>
      <p className="mt-1 text-sm text-muted-foreground @lg:text-base">
        Jadwal ke rumah sakit atau klinik, hasil check-up, dan riwayat penyakit penghuni.
      </p>

      <div className="mt-6 grid grid-cols-2 gap-3 @4xl:grid-cols-4 @4xl:gap-4">
        <StatCard label="Jadwal mendatang" value={summary.upcoming} hint="Kunjungan terjadwal" icon={CalendarClock} />
        <StatCard label="Check-up 90 hari" value={summary.checkups90} hint="Hasil yang dicatat" icon={ClipboardCheck} />
        <StatCard label="Perlu check-up" value={summary.needCheckup} hint="Belum periksa 6 bulan" icon={Stethoscope} />
        <StatCard label="Kondisi aktif" value={summary.activeConditions} hint="Penyakit belum sembuh" icon={HeartPulse} />
      </div>

      <div className="mt-4 grid items-start gap-4 @4xl:grid-cols-3">
        <Panel title="Jadwal kunjungan" className="@4xl:col-span-2">
          <ScheduleBoard schedules={schedules} residents={residents} canEdit={canEdit} />
        </Panel>

        <div className="space-y-4">
          <Panel title="Penyakit terbanyak" description="Dari kondisi yang belum sembuh.">
            {summary.topConditions.length === 0 ? (
              <p className="rounded-2xl border border-dashed border-border p-4 text-center text-sm text-muted-foreground">
                Belum ada data.
              </p>
            ) : (
              <ul className="space-y-3.5">
                {summary.topConditions.map((c) => (
                  <li key={c.name}>
                    <div className="flex items-baseline justify-between gap-3 text-sm">
                      <span className="min-w-0 truncate font-medium">{c.name}</span>
                      <span className="tabular-nums text-muted-foreground">{c.count} orang</span>
                    </div>
                    <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-muted">
                      <div
                        className="h-full rounded-full bg-primary"
                        style={{ width: `${(c.count / maxCount) * 100}%` }}
                      />
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          <Panel title="Check-up terbaru">
            {recent.length === 0 ? (
              <p className="rounded-2xl border border-dashed border-border p-4 text-center text-sm text-muted-foreground">
                Belum ada hasil check-up.
              </p>
            ) : (
              <ul className="divide-y divide-border">
                {recent.map((c) => {
                  const bpTone = bloodPressureTone(c.systolic, c.diastolic);
                  const bsTone = bloodSugarTone(c.bloodSugar);
                  return (
                    <li key={c.id} className="py-3 first:pt-0 last:pb-0">
                      <Link
                        href={`/residents/${c.residentId}`}
                        className="block truncate text-sm font-medium hover:text-primary"
                      >
                        {c.residentName}
                      </Link>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {formatDate(c.checkupDate)}
                        {bloodPressureText(c) && (
                          <>
                            {" · Tensi "}
                            <span className={cn("font-medium", bpTone && toneClass[bpTone])}>
                              {bloodPressureText(c)}
                            </span>
                          </>
                        )}
                        {c.bloodSugar != null && (
                          <>
                            {" · Gula "}
                            <span className={cn("font-medium", bsTone && toneClass[bsTone])}>
                              {c.bloodSugar}
                            </span>
                          </>
                        )}
                      </p>
                    </li>
                  );
                })}
              </ul>
            )}
          </Panel>
        </div>
      </div>
    </div>
  );
}
