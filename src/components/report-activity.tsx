import Link from "next/link";
import { BedDouble, CalendarClock, History } from "lucide-react";
import { formatDateTime } from "@/lib/format";
import { visitKindLabel } from "@/lib/medical";
import type { MedicalRoomReport } from "@/lib/report-data";

const WIB = "Asia/Jakarta";

function Card({
  title,
  icon: Icon,
  link,
  className,
  children,
}: {
  title: string;
  icon: typeof History;
  link?: { href: string; label: string };
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <section
      className={`rounded-3xl border border-border bg-card p-5 shadow-sm @lg:p-6 ${className ?? ""}`}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <Icon className="size-[18px]" />
          </div>
          <h2 className="truncate text-base font-semibold tracking-tight">{title}</h2>
        </div>
        {link && (
          <Link href={link.href} className="shrink-0 text-sm text-primary hover:underline">
            {link.label}
          </Link>
        )}
      </div>
      <div className="mt-5">{children}</div>
    </section>
  );
}

export function ReportActivity({ report }: { report: MedicalRoomReport }) {
  const { rooms, capacity, occupied, upcoming, summary, changes } = report;
  const pct = capacity ? Math.round((occupied / capacity) * 100) : 0;
  const emptyRooms = rooms.filter((r) => r.occupants.length === 0);

  return (
    <div className="mt-6 space-y-4 @lg:mt-8">
      <div>
        <h2 className="text-xl font-semibold tracking-tight">Kamar dan medis</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Ringkasan terkini. Setiap penambahan jadwal, perpindahan kamar, dan hasil check-up langsung masuk di sini.
        </p>
      </div>

      <div className="grid gap-4 @4xl:grid-cols-2">
        <Card title="Hunian kamar" icon={BedDouble} link={{ href: "/rooms", label: "Lihat kamar" }}>
          <p className="text-4xl font-semibold leading-none tabular-nums tracking-tight">
            {occupied}
            <span className="text-lg font-normal text-muted-foreground"> / {capacity} tempat</span>
          </p>
          <div className="mt-4 h-2.5 overflow-hidden rounded-full bg-muted">
            <div className="h-full rounded-full bg-primary" style={{ width: `${pct}%` }} />
          </div>
          <p className="mt-2 text-sm text-muted-foreground">
            {rooms.length} kamar · {emptyRooms.length} kamar kosong
          </p>
          {emptyRooms.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-1.5">
              {emptyRooms.map((r) => (
                <span
                  key={r.id}
                  className="rounded-full bg-muted px-2.5 py-1 text-xs font-medium text-muted-foreground"
                >
                  {r.name}
                  {r.capacity === 2 && " (berdua)"}
                </span>
              ))}
            </div>
          )}
        </Card>

        <Card title="Jadwal medis" icon={CalendarClock} link={{ href: "/medical", label: "Lihat jadwal" }}>
          <p className="text-sm text-muted-foreground">
            {summary.upcoming} mendatang · {report.doneCount} selesai · {report.cancelledCount} dibatalkan ·{" "}
            {summary.needCheckup} penghuni perlu check-up
          </p>
          {upcoming.length === 0 ? (
            <p className="mt-4 rounded-2xl border border-dashed border-border p-4 text-center text-sm text-muted-foreground">
              Belum ada jadwal mendatang.
            </p>
          ) : (
            <ul className="mt-4 divide-y divide-border">
              {upcoming.map((s) => (
                <li key={s.id} className="flex items-start justify-between gap-3 py-3 first:pt-0 last:pb-0">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{s.facility}</p>
                    <p className="text-xs text-muted-foreground">
                      {visitKindLabel[s.kind]} · {s.participants.length} penghuni
                    </p>
                  </div>
                  <p className="shrink-0 text-right text-xs text-muted-foreground">
                    {new Intl.DateTimeFormat("id-ID", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                      timeZone: WIB,
                    }).format(new Date(s.scheduledAt))}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card
          title="Perubahan terbaru"
          icon={History}
          link={{ href: "/history", label: "Semua riwayat" }}
          className="@4xl:col-span-2"
        >
          {changes.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-border p-4 text-center text-sm text-muted-foreground">
              Belum ada perubahan kamar atau medis.
            </p>
          ) : (
            <ul className="divide-y divide-border">
              {changes.map((c) => (
                <li
                  key={c.id}
                  className="flex flex-col gap-1 py-3 first:pt-0 last:pb-0 @2xl:flex-row @2xl:items-start @2xl:justify-between @2xl:gap-6"
                >
                  <div className="min-w-0">
                    <p className="break-words text-sm">{c.summary}</p>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {c.residentName} · oleh {c.actor}
                    </p>
                  </div>
                  <time dateTime={c.timestamp} className="shrink-0 text-xs text-muted-foreground">
                    {formatDateTime(c.timestamp)}
                  </time>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}
