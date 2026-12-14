"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import {
  ArrowDownLeft,
  ArrowUpRight,
  HeartHandshake,
  Pencil,
  Plus,
  Search,
  Trash2,
  Wallet,
} from "lucide-react";
import {
  deleteCareRecordAction,
  deleteFinancialTransactionAction,
} from "@/app/actions/transactions";
import {
  CareRecordDialog,
  FinancialTransactionDialog,
} from "@/components/transaction-dialogs";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatDate, formatDateTime, formatRupiah } from "@/lib/format";
import {
  careTypeLabel,
  paymentMethodLabel,
  paymentStatusLabel,
  transactionCategoryLabel,
} from "@/lib/labels";
import { cn } from "@/lib/utils";
import type { Resident } from "@/types/resident";
import type {
  CareRecord,
  CareType,
  FinancialTransaction,
  TransactionType,
} from "@/types/transaction";
import type { StaffRole } from "@/types/history";

type Tab = "keuangan" | "layanan";
type FinFilter = "semua" | TransactionType;
type CareFilter = "semua" | CareType;

const finFilters: { value: FinFilter; label: string }[] = [
  { value: "semua", label: "Semua" },
  { value: "pemasukan", label: "Pemasukan" },
  { value: "pengeluaran", label: "Pengeluaran" },
];

const careFilters: { value: CareFilter; label: string }[] = [
  { value: "semua", label: "Semua" },
  { value: "pemeriksaan", label: "Pemeriksaan" },
  { value: "pemberian_obat", label: "Obat" },
  { value: "kunjungan", label: "Kunjungan" },
  { value: "izin_keluar", label: "Izin keluar" },
];

export function TransactionsPanel({
  financials,
  careRecords,
  residents,
  userRole,
}: {
  financials: FinancialTransaction[];
  careRecords: CareRecord[];
  residents: Resident[];
  userRole: StaffRole;
}) {
  const [tab, setTab] = useState<Tab>("keuangan");
  const [query, setQuery] = useState("");
  const [finFilter, setFinFilter] = useState<FinFilter>("semua");
  const [careFilter, setCareFilter] = useState<CareFilter>("semua");

  const [finDialogOpen, setFinDialogOpen] = useState(false);
  const [editingFin, setEditingFin] = useState<FinancialTransaction | null>(null);
  const [careDialogOpen, setCareDialogOpen] = useState(false);
  const [editingCare, setEditingCare] = useState<CareRecord | null>(null);
  const [pendingDelete, startDelete] = useTransition();

  const canManageFinancial = userRole !== "pengasuh";

  const summary = useMemo(() => {
    const pemasukan = financials
      .filter((t) => t.type === "pemasukan" && t.status === "lunas")
      .reduce((acc, t) => acc + t.amount, 0);
    const pengeluaran = financials
      .filter((t) => t.type === "pengeluaran" && t.status === "lunas")
      .reduce((acc, t) => acc + t.amount, 0);
    return {
      pemasukan,
      pengeluaran,
      saldo: pemasukan - pengeluaran,
      layananCount: careRecords.length,
    };
  }, [financials, careRecords]);

  const filteredFinancials = useMemo(() => {
    const q = query.trim().toLowerCase();
    return financials.filter((t) => {
      const matchType = finFilter === "semua" || t.type === finFilter;
      const matchQuery =
        q === "" ||
        t.description.toLowerCase().includes(q) ||
        (t.residentName ?? "").toLowerCase().includes(q) ||
        (t.counterparty ?? "").toLowerCase().includes(q) ||
        transactionCategoryLabel[t.category].toLowerCase().includes(q);
      return matchType && matchQuery;
    });
  }, [financials, query, finFilter]);

  const filteredCare = useMemo(() => {
    const q = query.trim().toLowerCase();
    return careRecords.filter((c) => {
      const matchType = careFilter === "semua" || c.type === careFilter;
      const matchQuery =
        q === "" ||
        c.title.toLowerCase().includes(q) ||
        c.residentName.toLowerCase().includes(q) ||
        (c.notes ?? "").toLowerCase().includes(q) ||
        (c.medication ?? "").toLowerCase().includes(q) ||
        (c.visitorName ?? "").toLowerCase().includes(q);
      return matchType && matchQuery;
    });
  }, [careRecords, query, careFilter]);

  const stats = [
    {
      label: "Total pemasukan",
      value: formatRupiah(summary.pemasukan),
      hint: "Transaksi lunas",
      icon: ArrowDownLeft,
    },
    {
      label: "Total pengeluaran",
      value: formatRupiah(summary.pengeluaran),
      hint: "Transaksi lunas",
      icon: ArrowUpRight,
    },
    {
      label: "Saldo kas",
      value: formatRupiah(summary.saldo),
      hint: "Pemasukan dikurangi pengeluaran",
      icon: Wallet,
    },
    {
      label: "Layanan & perawatan",
      value: String(summary.layananCount),
      hint: "Pemeriksaan, obat, kunjungan",
      icon: HeartHandshake,
    },
  ];

  function handleDeleteFinancial(id: string) {
    if (!window.confirm("Hapus transaksi keuangan ini?")) return;
    startDelete(async () => {
      await deleteFinancialTransactionAction(id);
    });
  }

  function handleDeleteCare(id: string) {
    if (!window.confirm("Hapus catatan layanan ini?")) return;
    startDelete(async () => {
      await deleteCareRecordAction(id);
    });
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 @4xl:grid-cols-4 @4xl:gap-4">
        {stats.map(({ label, value, hint, icon: Icon }) => (
          <div
            key={label}
            className="relative min-w-0 rounded-3xl border border-border bg-card p-4 shadow-sm sm:p-5"
          >
            <div className="absolute right-3 top-3 flex size-9 items-center justify-center rounded-2xl bg-primary/10 text-primary sm:right-4 sm:top-4">
              <Icon className="size-[18px]" />
            </div>
            <p className="truncate pr-11 text-[13px] font-medium text-muted-foreground">
              {label}
            </p>
            <p className="mt-2 truncate text-xl font-semibold tabular-nums tracking-tight sm:text-2xl">
              {value}
            </p>
            <p className="mt-1 truncate text-xs text-muted-foreground">{hint}</p>
          </div>
        ))}
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="inline-flex w-fit rounded-2xl bg-muted p-1">
          <button
            type="button"
            onClick={() => setTab("keuangan")}
            className={cn(
              "rounded-xl px-4 py-2 text-sm font-medium transition-all",
              tab === "keuangan"
                ? "bg-card shadow-sm"
                : "text-foreground/60 hover:text-foreground",
            )}
          >
            Keuangan ({financials.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("layanan")}
            className={cn(
              "rounded-xl px-4 py-2 text-sm font-medium transition-all",
              tab === "layanan"
                ? "bg-card shadow-sm"
                : "text-foreground/60 hover:text-foreground",
            )}
          >
            Layanan & Perawatan ({careRecords.length})
          </button>
        </div>

        <div className="flex flex-wrap gap-2">
          {tab === "keuangan" ? (
            canManageFinancial && (
              <Button
                type="button"
                onClick={() => {
                  setEditingFin(null);
                  setFinDialogOpen(true);
                }}
                className="h-10 rounded-xl px-4"
              >
                <Plus className="size-4" />
                Catat Keuangan
              </Button>
            )
          ) : (
            <Button
              type="button"
              onClick={() => {
                setEditingCare(null);
                setCareDialogOpen(true);
              }}
              className="h-10 rounded-xl px-4"
            >
              <Plus className="size-4" />
              Catat Layanan
            </Button>
          )}
        </div>
      </div>

      <div className="flex flex-col gap-3 @2xl:flex-row @2xl:items-center @2xl:justify-between">
        <div className="relative w-full @2xl:max-w-sm">
          <Search className="absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              tab === "keuangan"
                ? "Cari keterangan, penghuni, atau donatur"
                : "Cari kegiatan, nama penghuni, atau obat"
            }
            className="h-11 rounded-2xl border-0 bg-muted pl-10 shadow-none"
          />
        </div>

        <div className="inline-flex max-w-full overflow-x-auto rounded-2xl bg-muted p-1">
          {(tab === "keuangan" ? finFilters : careFilters).map((f) => {
            const active =
              tab === "keuangan" ? finFilter === f.value : careFilter === f.value;
            return (
              <button
                key={f.value}
                type="button"
                onClick={() =>
                  tab === "keuangan"
                    ? setFinFilter(f.value as FinFilter)
                    : setCareFilter(f.value as CareFilter)
                }
                className={cn(
                  "whitespace-nowrap rounded-xl px-3.5 py-1.5 text-sm font-medium transition-all",
                  active
                    ? "bg-card shadow-sm"
                    : "text-foreground/60 hover:text-foreground",
                )}
              >
                {f.label}
              </button>
            );
          })}
        </div>
      </div>

      {tab === "keuangan" ? (
        filteredFinancials.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-border bg-card p-10 text-center">
            <p className="text-sm font-medium">Belum ada transaksi keuangan</p>
            <p className="mt-1 text-xs text-muted-foreground">
              Catat iuran penghuni, donasi, atau pengeluaran operasional panti di sini.
            </p>
          </div>
        ) : (
          <>
            <div className="hidden overflow-hidden rounded-3xl border border-border bg-card shadow-sm md:block">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Tanggal</TableHead>
                    <TableHead>Keterangan</TableHead>
                    <TableHead>Kategori</TableHead>
                    <TableHead>Penghuni / Pihak</TableHead>
                    <TableHead>Metode & Status</TableHead>
                    <TableHead className="text-right">Nominal</TableHead>
                    {canManageFinancial && <TableHead className="w-24 text-right">Aksi</TableHead>}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredFinancials.map((t) => (
                    <TableRow key={t.id}>
                      <TableCell className="whitespace-nowrap text-muted-foreground">
                        {formatDate(t.transactionDate)}
                      </TableCell>
                      <TableCell>
                        <p className="font-medium">{t.description}</p>
                        <p className="text-xs text-muted-foreground">
                          Dicatat oleh {t.recordedBy}
                        </p>
                      </TableCell>
                      <TableCell>
                        <Badge variant="secondary" className="rounded-lg">
                          {transactionCategoryLabel[t.category]}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {t.residentId && t.residentName ? (
                          <Link
                            href={`/residents/${t.residentId}`}
                            className="font-medium text-primary hover:underline"
                          >
                            {t.residentName}
                          </Link>
                        ) : (
                          <span>{t.counterparty || "Kas Panti"}</span>
                        )}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs text-muted-foreground">
                            {paymentMethodLabel[t.paymentMethod]}
                          </span>
                          <Badge
                            variant={t.status === "lunas" ? "default" : "outline"}
                            className="rounded-lg text-[11px]"
                          >
                            {paymentStatusLabel[t.status]}
                          </Badge>
                        </div>
                      </TableCell>
                      <TableCell
                        className={cn(
                          "whitespace-nowrap text-right font-semibold tabular-nums",
                          t.type === "pemasukan"
                            ? "text-emerald-600 dark:text-emerald-400"
                            : "text-rose-600 dark:text-rose-400",
                        )}
                      >
                        {t.type === "pemasukan" ? "+" : "-"}
                        {formatRupiah(t.amount)}
                      </TableCell>
                      {canManageFinancial && (
                        <TableCell className="text-right">
                          <div className="inline-flex items-center gap-1">
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              aria-label="Ubah transaksi"
                              onClick={() => {
                                setEditingFin(t);
                                setFinDialogOpen(true);
                              }}
                              className="size-8 rounded-lg"
                            >
                              <Pencil className="size-3.5" />
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              aria-label="Hapus transaksi"
                              disabled={pendingDelete}
                              onClick={() => handleDeleteFinancial(t.id)}
                              className="size-8 rounded-lg text-destructive hover:text-destructive"
                            >
                              <Trash2 className="size-3.5" />
                            </Button>
                          </div>
                        </TableCell>
                      )}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>

            <div className="grid gap-3 md:hidden">
              {filteredFinancials.map((t) => (
                <div
                  key={t.id}
                  className="rounded-2xl border border-border bg-card p-4 shadow-sm"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-medium">{t.description}</p>
                      <p className="text-xs text-muted-foreground">
                        {formatDate(t.transactionDate)} · {transactionCategoryLabel[t.category]}
                      </p>
                    </div>
                    <p
                      className={cn(
                        "shrink-0 font-semibold tabular-nums",
                        t.type === "pemasukan"
                          ? "text-emerald-600 dark:text-emerald-400"
                          : "text-rose-600 dark:text-rose-400",
                      )}
                    >
                      {t.type === "pemasukan" ? "+" : "-"}
                      {formatRupiah(t.amount)}
                    </p>
                  </div>
                  <div className="mt-3 flex items-center justify-between text-xs text-muted-foreground">
                    <span>
                      {t.residentName ?? t.counterparty ?? "Kas Panti"} ·{" "}
                      {paymentMethodLabel[t.paymentMethod]} ({paymentStatusLabel[t.status]})
                    </span>
                    {canManageFinancial && (
                      <div className="flex gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingFin(t);
                            setFinDialogOpen(true);
                          }}
                          className="rounded-lg px-2 py-1 text-foreground hover:bg-muted"
                        >
                          Ubah
                        </button>
                        <button
                          type="button"
                          disabled={pendingDelete}
                          onClick={() => handleDeleteFinancial(t.id)}
                          className="rounded-lg px-2 py-1 text-destructive hover:bg-muted"
                        >
                          Hapus
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </>
        )
      ) : filteredCare.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-border bg-card p-10 text-center">
          <p className="text-sm font-medium">Belum ada catatan layanan & perawatan</p>
          <p className="mt-1 text-xs text-muted-foreground">
            Catat pemeriksaan kesehatan, pemberian obat, kunjungan keluarga, atau izin keluar penghuni.
          </p>
        </div>
      ) : (
        <>
          <div className="hidden overflow-hidden rounded-3xl border border-border bg-card shadow-sm md:block">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Waktu</TableHead>
                  <TableHead>Penghuni</TableHead>
                  <TableHead>Jenis</TableHead>
                  <TableHead>Kegiatan & Detail</TableHead>
                  <TableHead>Petugas</TableHead>
                  <TableHead className="text-right">Biaya</TableHead>
                  <TableHead className="w-24 text-right">Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredCare.map((c) => (
                  <TableRow key={c.id}>
                    <TableCell className="whitespace-nowrap text-muted-foreground">
                      {formatDateTime(c.occurredAt)}
                    </TableCell>
                    <TableCell>
                      <Link
                        href={`/residents/${c.residentId}`}
                        className="font-medium text-primary hover:underline"
                      >
                        {c.residentName}
                      </Link>
                    </TableCell>
                    <TableCell>
                      <Badge variant="secondary" className="rounded-lg">
                        {careTypeLabel[c.type]}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <p className="font-medium">{c.title}</p>
                      <p className="text-xs text-muted-foreground">
                        {[
                          c.vitals && `Vital: ${c.vitals}`,
                          c.medication && `Obat: ${c.medication}`,
                          c.visitorName && `Pihak: ${c.visitorName}`,
                          c.notes,
                        ]
                          .filter(Boolean)
                          .join(" · ") || "Tidak ada catatan tambahan"}
                      </p>
                    </TableCell>
                    <TableCell className="text-muted-foreground">{c.recordedBy}</TableCell>
                    <TableCell className="whitespace-nowrap text-right tabular-nums">
                      {c.cost ? formatRupiah(c.cost) : "-"}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="inline-flex items-center gap-1">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          aria-label="Ubah layanan"
                          onClick={() => {
                            setEditingCare(c);
                            setCareDialogOpen(true);
                          }}
                          className="size-8 rounded-lg"
                        >
                          <Pencil className="size-3.5" />
                        </Button>
                        {canManageFinancial && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            aria-label="Hapus layanan"
                            disabled={pendingDelete}
                            onClick={() => handleDeleteCare(c.id)}
                            className="size-8 rounded-lg text-destructive hover:text-destructive"
                          >
                            <Trash2 className="size-3.5" />
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          <div className="grid gap-3 md:hidden">
            {filteredCare.map((c) => (
              <div
                key={c.id}
                className="rounded-2xl border border-border bg-card p-4 shadow-sm"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-medium">{c.title}</p>
                    <p className="text-xs text-muted-foreground">
                      {c.residentName} · {careTypeLabel[c.type]}
                    </p>
                  </div>
                  <span className="shrink-0 text-xs font-medium text-muted-foreground">
                    {c.cost ? formatRupiah(c.cost) : formatDateTime(c.occurredAt)}
                  </span>
                </div>
                {(c.vitals || c.medication || c.visitorName || c.notes) && (
                  <p className="mt-2 text-xs text-muted-foreground">
                    {[
                      c.vitals && `Vital: ${c.vitals}`,
                      c.medication && `Obat: ${c.medication}`,
                      c.visitorName && `Pihak: ${c.visitorName}`,
                      c.notes,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                )}
                <div className="mt-3 flex items-center justify-between text-xs text-muted-foreground">
                  <span>
                    {formatDateTime(c.occurredAt)} · {c.recordedBy}
                  </span>
                  <div className="flex gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingCare(c);
                        setCareDialogOpen(true);
                      }}
                      className="rounded-lg px-2 py-1 text-foreground hover:bg-muted"
                    >
                      Ubah
                    </button>
                    {canManageFinancial && (
                      <button
                        type="button"
                        disabled={pendingDelete}
                        onClick={() => handleDeleteCare(c.id)}
                        className="rounded-lg px-2 py-1 text-destructive hover:bg-muted"
                      >
                        Hapus
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      <FinancialTransactionDialog
        open={finDialogOpen}
        onOpenChange={setFinDialogOpen}
        residents={residents}
        initial={editingFin}
      />

      <CareRecordDialog
        open={careDialogOpen}
        onOpenChange={setCareDialogOpen}
        residents={residents}
        initial={editingCare}
      />
    </div>
  );
}
