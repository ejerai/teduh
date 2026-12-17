"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeftRight,
  BedDouble,
  CalendarClock,
  FileText,
  HeartHandshake,
  Pencil,
  Plus,
  Search,
  Stethoscope,
  Trash2,
  type LucideIcon,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { formatDateTime } from "@/lib/format";
import {
  categoryLabel,
  describe,
  objectName,
  wibDay,
  type HistoryCategory,
  type HistoryVerb,
} from "@/lib/history-meta";
import { cn } from "@/lib/utils";
import type { HistoryEntry, StaffRole } from "@/types/history";

type Filter = "semua" | HistoryCategory;
type Period = "semua" | "hari" | "7" | "30";

const filters: Filter[] = ["semua", "penghuni", "transaksi", "layanan", "medis", "jadwal", "kamar"];

const periods: { value: Period; label: string }[] = [
  { value: "semua", label: "Semua waktu" },
  { value: "hari", label: "Hari ini" },
  { value: "7", label: "7 hari" },
  { value: "30", label: "30 hari" },
];

const categoryStyle: Record<HistoryCategory, { icon: LucideIcon; className: string }> = {
  penghuni: { icon: Pencil, className: "bg-primary/10 text-primary" },
  transaksi: {
    icon: ArrowLeftRight,
    className: "bg-violet-100 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300",
  },
  layanan: {
    icon: HeartHandshake,
    className: "bg-pink-100 text-pink-700 dark:bg-pink-500/15 dark:text-pink-300",
  },
  medis: {
    icon: Stethoscope,
    className: "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300",
  },
  jadwal: {
    icon: CalendarClock,
    className: "bg-sky-100 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300",
  },
  kamar: {
    icon: BedDouble,
    className: "bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300",
  },
};

const verbStyle: Record<HistoryVerb, string> = {
  Ditambahkan: "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300",
  Diperbarui: "bg-primary/10 text-primary",
  Diubah: "bg-primary/10 text-primary",
  Dihapus: "bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-300",
  Ditempatkan: "bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300",
  Dipindahkan: "bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300",
  Dikeluarkan: "bg-zinc-200 text-zinc-700 dark:bg-zinc-500/20 dark:text-zinc-300",
  "Status diubah": "bg-sky-100 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300",
  Berkas: "bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300",
};

const roleLabel: Record<StaffRole, string> = {
  admin: "Admin",
  petugas: "Petugas",
  pengasuh: "Pengasuh",
};

// ikon penghuni mengikuti jenis aksi
const residentIcon = { tambah: Plus, ubah: Pencil, berkas: FileText, hapus: Trash2, transaksi: Pencil };

export function HistoryList({ entries }: { entries: HistoryEntry[] }) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("semua");
  const [period, setPeriod] = useState<Period>("semua");

  const rows = useMemo(
    () => entries.map((e) => ({ e, info: describe(e) })).sort((a, b) => b.e.timestamp.localeCompare(a.e.timestamp)),
    [entries],
  );

  const counts = useMemo(() => {
    const c: Record<string, number> = { semua: rows.length };
    for (const r of rows) c[r.info.category] = (c[r.info.category] ?? 0) + 1;
    return c;
  }, [rows]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const today = wibDay(new Date().toISOString());
    const limit = period === "7" || period === "30" ? wibDay(new Date(Date.now() - Number(period) * 86400000).toISOString()) : null;
    return rows.filter(({ e, info }) => {
      if (filter !== "semua" && info.category !== filter) return false;
      const day = wibDay(e.timestamp);
      if (period === "hari" && day !== today) return false;
      if (limit && day < limit) return false;
      if (q === "") return true;
      return (
        e.residentName.toLowerCase().includes(q) ||
        e.actor.toLowerCase().includes(q) ||
        e.summary.toLowerCase().includes(q)
      );
    });
  }, [rows, query, filter, period]);

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 @2xl:flex-row @2xl:items-center @2xl:justify-between">
        <div className="relative w-full @2xl:max-w-sm">
          <Search className="absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari penghuni, petugas, atau detail"
            className="h-11 rounded-2xl border-0 bg-muted pl-10 shadow-none"
          />
        </div>

        <div className="inline-flex max-w-full overflow-x-auto rounded-2xl bg-muted p-1">
          {periods.map((p) => (
            <button
              key={p.value}
              onClick={() => setPeriod(p.value)}
              className={cn(
                "shrink-0 rounded-xl px-3.5 py-1.5 text-sm font-medium transition-all",
                period === p.value ? "bg-card shadow-sm" : "text-foreground/60 hover:text-foreground",
              )}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      <div className="inline-flex max-w-full overflow-x-auto rounded-2xl bg-muted p-1">
        {filters.map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={cn(
              "shrink-0 rounded-xl px-3.5 py-1.5 text-sm font-medium transition-all",
              filter === f ? "bg-card shadow-sm" : "text-foreground/60 hover:text-foreground",
            )}
          >
            {f === "semua" ? "Semua" : categoryLabel[f]}
            <span className="ml-1.5 text-xs tabular-nums text-muted-foreground">{counts[f] ?? 0}</span>
          </button>
        ))}
      </div>

      <p className="text-xs text-muted-foreground">
        {filtered.length} dari {rows.length} aktivitas
      </p>

      <div className="overflow-hidden rounded-3xl bg-card shadow-sm ring-1 ring-border">
        {filtered.length === 0 ? (
          <p className="py-12 text-center text-sm text-muted-foreground">Tidak ada riwayat yang cocok.</p>
        ) : (
          <ul className="divide-y divide-border">
            {filtered.map(({ e, info }) => {
              const style = categoryStyle[info.category];
              const Icon = info.category === "penghuni" ? residentIcon[e.action] : style.icon;
              const name = objectName(e);
              return (
                <li key={e.id} className="flex gap-4 p-4 transition-colors hover:bg-muted/40 @lg:p-5">
                  <div className={cn("flex size-10 shrink-0 items-center justify-center rounded-2xl", style.className)}>
                    <Icon className="size-[18px]" />
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-col gap-1 @2xl:flex-row @2xl:items-start @2xl:justify-between @2xl:gap-6">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className={cn("rounded-full px-2.5 py-0.5 text-xs font-medium", style.className)}>
                          {categoryLabel[info.category]}
                        </span>
                        <span className={cn("rounded-full px-2.5 py-0.5 text-xs font-medium", verbStyle[info.verb])}>
                          {info.verb}
                        </span>
                      </div>
                      <time dateTime={e.timestamp} className="shrink-0 text-xs text-muted-foreground">
                        {formatDateTime(e.timestamp)}
                      </time>
                    </div>

                    <p className="mt-2 break-words text-sm font-medium">{info.title}</p>

                    {info.details.length > 0 && (
                      <dl className="mt-2 grid gap-x-6 gap-y-1 rounded-2xl bg-muted/50 p-3 text-xs @2xl:grid-cols-2">
                        {info.details.map((d, i) => (
                          <div key={i} className="flex min-w-0 gap-2">
                            {d.label && <dt className="shrink-0 text-muted-foreground">{d.label}</dt>}
                            <dd className="min-w-0 break-words font-medium">{d.value}</dd>
                          </div>
                        ))}
                      </dl>
                    )}

                    <p className="mt-2 text-xs text-muted-foreground">
                      {e.residentId ? "Penghuni: " : "Objek: "}
                      {e.residentId ? (
                        <Link href={`/residents/${e.residentId}`} className="font-medium text-foreground hover:text-primary">
                          {name}
                        </Link>
                      ) : (
                        <span className="font-medium text-foreground">{name}</span>
                      )}
                      {" · "}oleh <span className="font-medium text-foreground">{e.actor}</span> ({roleLabel[e.role]})
                    </p>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}