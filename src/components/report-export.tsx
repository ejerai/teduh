"use client";

import { useMemo, useState } from "react";
import { Download, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { HistoryCategory } from "@/lib/history-meta";
import { buildActivityCsv, buildActivityPdf, filterActivity } from "@/lib/report-activity-export";
import { cn } from "@/lib/utils";
import type { HistoryEntry } from "@/types/history";

const groups: { key: string; title: string; note: string; categories: HistoryCategory[] }[] = [
  {
    key: "transaksi",
    title: "Aktivitas transaksi",
    note: "Transaksi keuangan serta layanan dan perawatan.",
    categories: ["transaksi", "layanan"],
  },
  {
    key: "medis",
    title: "Aktivitas medis",
    note: "Riwayat penyakit, check-up, dan jadwal kunjungan.",
    categories: ["medis", "jadwal"],
  },
];

const dayText = (offset: number) => {
  const d = new Date(Date.now() - offset * 86400000);
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(d);
};

const shortDay = (iso: string) => iso.split("-").reverse().join("/");

function save(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}

export function ReportExport({ entries }: { entries: HistoryEntry[] }) {
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const period = from || to ? `${from ? shortDay(from) : "awal"} s.d. ${to ? shortDay(to) : "sekarang"}` : "Semua waktu";

  const presets = [
    { label: "Semua", range: ["", ""] },
    { label: "7 hari", range: [dayText(7), ""] },
    { label: "30 hari", range: [dayText(30), ""] },
    { label: "Bulan ini", range: [`${dayText(0).slice(0, 8)}01`, ""] },
  ];

  const rows = useMemo(
    () => Object.fromEntries(groups.map((g) => [g.key, filterActivity(entries, g.categories, from, to)])),
    [entries, from, to],
  );

  function csv(key: string, title: string) {
    const blob = new Blob([buildActivityCsv(rows[key])], { type: "text/csv;charset=utf-8" });
    save(blob, `${title.toLowerCase().replace(/ /g, "-")}-${dayText(0)}.csv`);
  }

  async function pdf(key: string, title: string) {
    setError(null);
    setBusy(key);
    try {
      const doc = await buildActivityPdf(`Laporan ${title}`, period, rows[key]);
      doc.save(`${title.toLowerCase().replace(/ /g, "-")}-${dayText(0)}.pdf`);
    } catch {
      setError("PDF gagal dibuat. Coba lagi, atau pakai CSV.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <section className="mt-6 space-y-4 @lg:mt-8">
      <div>
        <h2 className="text-xl font-semibold tracking-tight">Unduh aktivitas</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Catatan aktivitas lengkap dengan detail, dari halaman Transaksi dan Medis.
        </p>
      </div>

      <div className="flex flex-col gap-3 rounded-3xl border border-border bg-card p-5 shadow-sm @2xl:flex-row @2xl:items-end @lg:p-6">
        <div className="inline-flex max-w-full overflow-x-auto rounded-2xl bg-muted p-1">
          {presets.map((p) => {
            const active = from === p.range[0] && to === p.range[1];
            return (
              <button
                key={p.label}
                type="button"
                onClick={() => {
                  setFrom(p.range[0]);
                  setTo(p.range[1]);
                }}
                className={cn(
                  "shrink-0 rounded-xl px-3.5 py-1.5 text-sm font-medium transition-all",
                  active ? "bg-card shadow-sm" : "text-foreground/60 hover:text-foreground",
                )}
              >
                {p.label}
              </button>
            );
          })}
        </div>
        <label className="text-xs text-muted-foreground">
          Dariㅤ
          <Input type="date" value={from} max={to || undefined} onChange={(e) => setFrom(e.target.value)} className="mt-1 h-10 w-full rounded-xl @2xl:w-44" />
        </label>
        <label className="text-xs text-muted-foreground">
          Sampaiㅤ
          <Input type="date" value={to} min={from || undefined} onChange={(e) => setTo(e.target.value)} className="mt-1 h-10 w-full rounded-xl @2xl:w-44" />
        </label>
      </div>

      <div className="grid gap-4 @4xl:grid-cols-2">
        {groups.map((g) => (
          <div key={g.key} className="rounded-3xl border border-border bg-card p-5 shadow-sm @lg:p-6">
            <h3 className="text-base font-semibold tracking-tight">{g.title}</h3>
            <p className="mt-1 text-sm text-muted-foreground">{g.note}</p>
            <p className="mt-3 text-sm">
              <span className="text-2xl font-semibold tabular-nums">{rows[g.key].length}</span>
              <span className="text-muted-foreground"> aktivitas · {period}</span>
            </p>
            <div className="mt-4 grid grid-cols-2 gap-2.5">
              <Button type="button" disabled={rows[g.key].length === 0} onClick={() => csv(g.key, g.title)} className="h-11 rounded-xl font-semibold">
                <Download className="size-4" />
                Unduh CSV
              </Button>
              <Button
                type="button"
                variant="outline"
                disabled={rows[g.key].length === 0 || busy === g.key}
                onClick={() => pdf(g.key, g.title)}
                className="h-11 rounded-xl font-semibold"
              >
                <FileText className="size-4" />
                {busy === g.key ? "Membuat..." : "Unduh PDF"}
              </Button>
            </div>
          </div>
        ))}
      </div>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </section>
  );
}