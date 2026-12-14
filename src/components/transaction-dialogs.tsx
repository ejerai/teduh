"use client";

import { useActionState, useEffect } from "react";
import { AlertCircle } from "lucide-react";
import {
  createCareRecordAction,
  createFinancialTransactionAction,
  updateCareRecordAction,
  updateFinancialTransactionAction,
  type TransactionActionState,
} from "@/app/actions/transactions";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  CARE_TYPES,
  PAYMENT_METHODS,
  PAYMENT_STATUSES,
  TRANSACTION_CATEGORIES,
  TRANSACTION_TYPES,
  careTypeLabel,
  paymentMethodLabel,
  paymentStatusLabel,
  transactionCategoryLabel,
  transactionTypeLabel,
} from "@/lib/labels";
import type { Resident } from "@/types/resident";
import type { CareRecord, FinancialTransaction } from "@/types/transaction";

const selectClass =
  "flex h-10 w-full rounded-xl border border-input bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring";
const textareaClass =
  "flex min-h-20 w-full rounded-xl border border-input bg-background px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring";

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return <p className="text-xs text-destructive">{message}</p>;
}

function todayDate() {
  return new Date().toISOString().slice(0, 10);
}

function nowDateTimeLocal() {
  const now = new Date();
  const offset = now.getTimezoneOffset() * 60000;
  return new Date(now.getTime() - offset).toISOString().slice(0, 16);
}

function toDateTimeLocal(iso: string) {
  const d = new Date(iso);
  const offset = d.getTimezoneOffset() * 60000;
  return new Date(d.getTime() - offset).toISOString().slice(0, 16);
}

export function FinancialTransactionDialog({
  open,
  onOpenChange,
  residents,
  initial,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  residents: Resident[];
  initial?: FinancialTransaction | null;
}) {
  const action = initial
    ? updateFinancialTransactionAction.bind(null, initial.id)
    : createFinancialTransactionAction;
  const [state, formAction, pending] = useActionState<TransactionActionState, FormData>(
    action,
    {},
  );

  useEffect(() => {
    if (state.ok) {
      onOpenChange(false);
    }
  }, [state.ok, onOpenChange]);

  return (
    <Dialog open={open} onOpenChange={(next) => !pending && onOpenChange(next)}>
      <DialogContent className="max-h-[90vh] overflow-y-auto rounded-3xl sm:max-w-lg">
        <form
          key={`${initial?.id ?? "new"}-${open}`}
          action={formAction}
          className="grid gap-4"
        >
          <DialogHeader className="pr-8 text-left">
            <DialogTitle className="text-lg font-semibold tracking-tight">
              {initial ? "Ubah Transaksi Keuangan" : "Catat Transaksi Keuangan"}
            </DialogTitle>
            <DialogDescription>
              Catat pemasukan (iuran penghuni, donasi) atau pengeluaran operasional panti.
            </DialogDescription>
          </DialogHeader>

          {state.message && !state.ok && (
            <div className="flex items-start gap-2 rounded-2xl bg-destructive/10 px-3.5 py-2.5 text-sm text-destructive">
              <AlertCircle className="mt-0.5 size-4 shrink-0" />
              <span>{state.message}</span>
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="grid gap-1.5">
              <Label htmlFor="fin-type">Jenis</Label>
              <select
                id="fin-type"
                name="type"
                defaultValue={initial?.type ?? "pemasukan"}
                className={selectClass}
              >
                {TRANSACTION_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {transactionTypeLabel[t]}
                  </option>
                ))}
              </select>
              <FieldError message={state.errors?.type} />
            </div>

            <div className="grid gap-1.5">
              <Label htmlFor="fin-category">Kategori</Label>
              <select
                id="fin-category"
                name="category"
                defaultValue={initial?.category ?? "iuran_penghuni"}
                className={selectClass}
              >
                {TRANSACTION_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {transactionCategoryLabel[c]}
                  </option>
                ))}
              </select>
              <FieldError message={state.errors?.category} />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="grid gap-1.5">
              <Label htmlFor="fin-amount">Nominal (Rp)</Label>
              <Input
                id="fin-amount"
                name="amount"
                type="number"
                min={1}
                step={1000}
                placeholder="500000"
                defaultValue={initial?.amount ?? ""}
                className="h-10 rounded-xl"
                required
              />
              <FieldError message={state.errors?.amount} />
            </div>

            <div className="grid gap-1.5">
              <Label htmlFor="fin-date">Tanggal transaksi</Label>
              <Input
                id="fin-date"
                name="transactionDate"
                type="date"
                defaultValue={initial?.transactionDate ?? todayDate()}
                className="h-10 rounded-xl"
                required
              />
              <FieldError message={state.errors?.transactionDate} />
            </div>
          </div>

          <div className="grid gap-1.5">
            <Label htmlFor="fin-description">Keterangan</Label>
            <Input
              id="fin-description"
              name="description"
              placeholder="Contoh: Iuran bulan November / Pembelian obat rutin"
              defaultValue={initial?.description ?? ""}
              className="h-10 rounded-xl"
              required
            />
            <FieldError message={state.errors?.description} />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="grid gap-1.5">
              <Label htmlFor="fin-resident">Penghuni (opsional)</Label>
              <select
                id="fin-resident"
                name="residentId"
                defaultValue={initial?.residentId ?? ""}
                className={selectClass}
              >
                <option value="">Umum / Kas Panti</option>
                {residents.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.fullName}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid gap-1.5">
              <Label htmlFor="fin-counterparty">Dari / Kepada (opsional)</Label>
              <Input
                id="fin-counterparty"
                name="counterparty"
                placeholder="Nama keluarga / donatur / toko"
                defaultValue={initial?.counterparty ?? ""}
                className="h-10 rounded-xl"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="grid gap-1.5">
              <Label htmlFor="fin-method">Metode pembayaran</Label>
              <select
                id="fin-method"
                name="paymentMethod"
                defaultValue={initial?.paymentMethod ?? "tunai"}
                className={selectClass}
              >
                {PAYMENT_METHODS.map((m) => (
                  <option key={m} value={m}>
                    {paymentMethodLabel[m]}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid gap-1.5">
              <Label htmlFor="fin-status">Status</Label>
              <select
                id="fin-status"
                name="status"
                defaultValue={initial?.status ?? "lunas"}
                className={selectClass}
              >
                {PAYMENT_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {paymentStatusLabel[s]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <DialogFooter className="gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={pending}
              className="h-10 rounded-xl"
            >
              Batal
            </Button>
            <Button type="submit" disabled={pending} className="h-10 rounded-xl px-5">
              {pending ? "Menyimpan..." : initial ? "Simpan perubahan" : "Simpan transaksi"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function CareRecordDialog({
  open,
  onOpenChange,
  residents,
  initial,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  residents: Resident[];
  initial?: CareRecord | null;
}) {
  const action = initial
    ? updateCareRecordAction.bind(null, initial.id)
    : createCareRecordAction;
  const [state, formAction, pending] = useActionState<TransactionActionState, FormData>(
    action,
    {},
  );

  useEffect(() => {
    if (state.ok) {
      onOpenChange(false);
    }
  }, [state.ok, onOpenChange]);

  return (
    <Dialog open={open} onOpenChange={(next) => !pending && onOpenChange(next)}>
      <DialogContent className="max-h-[90vh] overflow-y-auto rounded-3xl sm:max-w-lg">
        <form
          key={`${initial?.id ?? "new"}-${open}`}
          action={formAction}
          className="grid gap-4"
        >
          <DialogHeader className="pr-8 text-left">
            <DialogTitle className="text-lg font-semibold tracking-tight">
              {initial ? "Ubah Catatan Layanan" : "Catat Layanan & Perawatan"}
            </DialogTitle>
            <DialogDescription>
              Rekam pemeriksaan kesehatan, pemberian obat, kunjungan keluarga, atau izin keluar penghuni.
            </DialogDescription>
          </DialogHeader>

          {state.message && !state.ok && (
            <div className="flex items-start gap-2 rounded-2xl bg-destructive/10 px-3.5 py-2.5 text-sm text-destructive">
              <AlertCircle className="mt-0.5 size-4 shrink-0" />
              <span>{state.message}</span>
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="grid gap-1.5">
              <Label htmlFor="care-resident">Penghuni</Label>
              <select
                id="care-resident"
                name="residentId"
                defaultValue={initial?.residentId ?? ""}
                className={selectClass}
                required
              >
                <option value="">Pilih penghuni...</option>
                {residents.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.fullName}
                  </option>
                ))}
              </select>
              <FieldError message={state.errors?.residentId} />
            </div>

            <div className="grid gap-1.5">
              <Label htmlFor="care-type">Jenis layanan</Label>
              <select
                id="care-type"
                name="type"
                defaultValue={initial?.type ?? "pemeriksaan"}
                className={selectClass}
              >
                {CARE_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {careTypeLabel[t]}
                  </option>
                ))}
              </select>
              <FieldError message={state.errors?.type} />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="grid gap-1.5">
              <Label htmlFor="care-title">Judul kegiatan</Label>
              <Input
                id="care-title"
                name="title"
                placeholder="Contoh: Cek tensi pagi / Kunjungan anak"
                defaultValue={initial?.title ?? ""}
                className="h-10 rounded-xl"
                required
              />
              <FieldError message={state.errors?.title} />
            </div>

            <div className="grid gap-1.5">
              <Label htmlFor="care-occurred">Waktu kejadian</Label>
              <Input
                id="care-occurred"
                name="occurredAt"
                type="datetime-local"
                defaultValue={
                  initial ? toDateTimeLocal(initial.occurredAt) : nowDateTimeLocal()
                }
                className="h-10 rounded-xl"
                required
              />
              <FieldError message={state.errors?.occurredAt} />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="grid gap-1.5">
              <Label htmlFor="care-vitals">Tanda vital (opsional)</Label>
              <Input
                id="care-vitals"
                name="vitals"
                placeholder="Contoh: TD 120/80, Suhu 36.5°C"
                defaultValue={initial?.vitals ?? ""}
                className="h-10 rounded-xl"
              />
            </div>

            <div className="grid gap-1.5">
              <Label htmlFor="care-medication">Obat / tindakan (opsional)</Label>
              <Input
                id="care-medication"
                name="medication"
                placeholder="Contoh: Amlodipine 5mg"
                defaultValue={initial?.medication ?? ""}
                className="h-10 rounded-xl"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="grid gap-1.5">
              <Label htmlFor="care-visitor">Pengunjung / pendamping (opsional)</Label>
              <Input
                id="care-visitor"
                name="visitorName"
                placeholder="Nama keluarga / penanggung jawab"
                defaultValue={initial?.visitorName ?? ""}
                className="h-10 rounded-xl"
              />
            </div>

            <div className="grid gap-1.5">
              <Label htmlFor="care-cost">Biaya layanan (Rp, opsional)</Label>
              <Input
                id="care-cost"
                name="cost"
                type="number"
                min={0}
                step={1000}
                placeholder="0"
                defaultValue={initial?.cost ?? ""}
                className="h-10 rounded-xl"
              />
              <FieldError message={state.errors?.cost} />
            </div>
          </div>

          <div className="grid gap-1.5">
            <Label htmlFor="care-notes">Catatan tambahan (opsional)</Label>
            <textarea
              id="care-notes"
              name="notes"
              placeholder="Kondisi penghuni, hasil pemeriksaan, atau keperluan izin..."
              defaultValue={initial?.notes ?? ""}
              className={textareaClass}
            />
          </div>

          <DialogFooter className="gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={pending}
              className="h-10 rounded-xl"
            >
              Batal
            </Button>
            <Button type="submit" disabled={pending} className="h-10 rounded-xl px-5">
              {pending ? "Menyimpan..." : initial ? "Simpan perubahan" : "Simpan catatan"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
