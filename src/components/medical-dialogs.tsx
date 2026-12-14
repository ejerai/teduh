"use client";

import { useMemo, useState, useTransition } from "react";
import { Search } from "lucide-react";
import {
  saveCheckupAction,
  saveConditionAction,
  saveScheduleAction,
  type CheckupInput,
  type ConditionInput,
  type ScheduleInput,
} from "@/app/actions/medical";
import {
  Field,
  FormError,
  Segmented,
  inputClass,
  selectClass,
  textareaClass,
} from "@/components/form-bits";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  CONDITION_STATUSES,
  VISIT_KINDS,
  conditionStatusLabel,
  todayJakarta,
  toJakartaInput,
  visitKindLabel,
} from "@/lib/medical";
import type {
  MedicalCheckup,
  MedicalCondition,
  MedicalSchedule,
  SchedulePerson,
} from "@/types/medical";

const contentClass = "max-h-[90dvh] overflow-y-auto rounded-3xl sm:max-w-lg";

/** Kerangka dialog form: buka/tutup, status simpan, dan pesan galat. */
function useFormDialog(save: () => Promise<{ ok: true } | { ok: false; message: string }>) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    startTransition(async () => {
      const result = await save();
      if (result.ok) setOpen(false);
      else setError(result.message);
    });
  }

  return { open, setOpen, error, setError, pending, submit };
}

function Footer({ pending, onCancel }: { pending: boolean; onCancel: () => void }) {
  return (
    <DialogFooter>
      <Button
        type="button"
        variant="outline"
        className="h-11 rounded-xl px-5"
        disabled={pending}
        onClick={onCancel}
      >
        Batal
      </Button>
      <Button type="submit" disabled={pending} className="h-11 rounded-xl px-6">
        {pending ? "Menyimpan..." : "Simpan"}
      </Button>
    </DialogFooter>
  );
}

// ---------- Riwayat penyakit ----------

const emptyCondition: ConditionInput = {
  name: "",
  status: "aktif",
  diagnosedAt: "",
  medication: "",
  notes: "",
};

export function ConditionDialog({
  residentId,
  condition,
  trigger,
}: {
  residentId: string;
  condition?: MedicalCondition;
  trigger: React.ReactNode;
}) {
  const initial: ConditionInput = condition
    ? {
        name: condition.name,
        status: condition.status,
        diagnosedAt: condition.diagnosedAt ?? "",
        medication: condition.medication ?? "",
        notes: condition.notes ?? "",
      }
    : emptyCondition;
  const [v, setV] = useState<ConditionInput>(initial);
  const f = useFormDialog(() => saveConditionAction(residentId, condition?.id ?? null, v));
  const set = <K extends keyof ConditionInput>(k: K, val: ConditionInput[K]) =>
    setV((p) => ({ ...p, [k]: val }));

  function onOpenChange(next: boolean) {
    if (f.pending) return;
    if (next) {
      setV(initial);
      f.setError(null);
    }
    f.setOpen(next);
  }

  return (
    <Dialog open={f.open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className={contentClass}>
        <form onSubmit={f.submit} className="grid gap-5">
          <DialogHeader className="pr-8 text-left">
            <DialogTitle className="text-lg font-semibold tracking-tight">
              {condition ? "Ubah riwayat penyakit" : "Tambah riwayat penyakit"}
            </DialogTitle>
            <DialogDescription>Catat penyakit atau kondisi yang pernah atau sedang dialami.</DialogDescription>
          </DialogHeader>

          <Field label="Nama penyakit" htmlFor="c-name" required>
            <Input
              id="c-name"
              required
              maxLength={120}
              value={v.name}
              onChange={(e) => set("name", e.target.value)}
              placeholder="Contoh: Hipertensi, Diabetes melitus"
              className={inputClass}
            />
          </Field>

          <Field label="Status" required>
            <Segmented
              value={v.status}
              onChange={(s) => set("status", s)}
              options={CONDITION_STATUSES.map((s) => ({ value: s, label: conditionStatusLabel[s] }))}
            />
          </Field>

          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Tanggal didiagnosis" htmlFor="c-date" hint="Kosongkan jika tidak diketahui.">
              <Input
                id="c-date"
                type="date"
                value={v.diagnosedAt}
                onChange={(e) => set("diagnosedAt", e.target.value)}
                className={inputClass}
              />
            </Field>
            <Field label="Obat rutin" htmlFor="c-med">
              <Input
                id="c-med"
                value={v.medication}
                onChange={(e) => set("medication", e.target.value)}
                placeholder="Contoh: Amlodipine 5 mg"
                className={inputClass}
              />
            </Field>
          </div>

          <Field label="Catatan" htmlFor="c-notes">
            <textarea
              id="c-notes"
              rows={3}
              value={v.notes}
              onChange={(e) => set("notes", e.target.value)}
              className={textareaClass}
            />
          </Field>

          <FormError message={f.error} />
          <Footer pending={f.pending} onCancel={() => onOpenChange(false)} />
        </form>
      </DialogContent>
    </Dialog>
  );
}

// ---------- Medical check-up ----------

const emptyCheckup = (): CheckupInput => ({
  checkupDate: todayJakarta(),
  facility: "",
  doctorName: "",
  systolic: "",
  diastolic: "",
  pulse: "",
  weightKg: "",
  bloodSugar: "",
  cholesterol: "",
  uricAcid: "",
  conclusion: "",
});

const str = (n: number | null) => (n == null ? "" : String(n).replace(".", ","));

export function CheckupDialog({
  residentId,
  checkup,
  trigger,
}: {
  residentId: string;
  checkup?: MedicalCheckup;
  trigger: React.ReactNode;
}) {
  const initial = (): CheckupInput =>
    checkup
      ? {
          checkupDate: checkup.checkupDate,
          facility: checkup.facility ?? "",
          doctorName: checkup.doctorName ?? "",
          systolic: str(checkup.systolic),
          diastolic: str(checkup.diastolic),
          pulse: str(checkup.pulse),
          weightKg: str(checkup.weightKg),
          bloodSugar: str(checkup.bloodSugar),
          cholesterol: str(checkup.cholesterol),
          uricAcid: str(checkup.uricAcid),
          conclusion: checkup.conclusion ?? "",
        }
      : emptyCheckup();
  const [v, setV] = useState<CheckupInput>(initial);
  const f = useFormDialog(() => saveCheckupAction(residentId, checkup?.id ?? null, v));
  const set = <K extends keyof CheckupInput>(k: K, val: string) => setV((p) => ({ ...p, [k]: val }));

  function onOpenChange(next: boolean) {
    if (f.pending) return;
    if (next) {
      setV(initial());
      f.setError(null);
    }
    f.setOpen(next);
  }

  const num = (id: keyof CheckupInput, label: string, unit: string, placeholder: string) => (
    <Field label={label} htmlFor={`k-${id}`} hint={unit}>
      <Input
        id={`k-${id}`}
        inputMode="decimal"
        value={v[id]}
        onChange={(e) => set(id, e.target.value)}
        placeholder={placeholder}
        className={inputClass}
      />
    </Field>
  );

  return (
    <Dialog open={f.open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className={contentClass}>
        <form onSubmit={f.submit} className="grid gap-5">
          <DialogHeader className="pr-8 text-left">
            <DialogTitle className="text-lg font-semibold tracking-tight">
              {checkup ? "Ubah hasil check-up" : "Catat hasil check-up"}
            </DialogTitle>
            <DialogDescription>Isi angka yang tersedia saja. Kolom kosong dilewati.</DialogDescription>
          </DialogHeader>

          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Tanggal check-up" htmlFor="k-date" required>
              <Input
                id="k-date"
                type="date"
                required
                value={v.checkupDate}
                onChange={(e) => set("checkupDate", e.target.value)}
                className={inputClass}
              />
            </Field>
            <Field label="Rumah sakit / klinik" htmlFor="k-facility">
              <Input
                id="k-facility"
                value={v.facility}
                onChange={(e) => set("facility", e.target.value)}
                className={inputClass}
              />
            </Field>
            <Field label="Dokter pemeriksa" htmlFor="k-doctor" className="sm:col-span-2">
              <Input
                id="k-doctor"
                value={v.doctorName}
                onChange={(e) => set("doctorName", e.target.value)}
                className={inputClass}
              />
            </Field>
          </div>

          <div className="grid grid-cols-2 gap-5">
            {num("systolic", "Tensi atas", "mmHg", "130")}
            {num("diastolic", "Tensi bawah", "mmHg", "80")}
            {num("pulse", "Denyut nadi", "kali/menit", "78")}
            {num("weightKg", "Berat badan", "kg", "52,5")}
            {num("bloodSugar", "Gula darah", "mg/dL", "110")}
            {num("cholesterol", "Kolesterol total", "mg/dL", "190")}
            {num("uricAcid", "Asam urat", "mg/dL", "5,5")}
          </div>

          <Field label="Kesimpulan dokter" htmlFor="k-conclusion">
            <textarea
              id="k-conclusion"
              rows={3}
              value={v.conclusion}
              onChange={(e) => set("conclusion", e.target.value)}
              className={textareaClass}
            />
          </Field>

          <FormError message={f.error} />
          <Footer pending={f.pending} onCancel={() => onOpenChange(false)} />
        </form>
      </DialogContent>
    </Dialog>
  );
}

// ---------- Jadwal rumah sakit / klinik ----------

function ParticipantPicker({
  residents,
  selected,
  onChange,
}: {
  residents: SchedulePerson[];
  selected: string[];
  onChange: (ids: string[]) => void;
}) {
  const [q, setQ] = useState("");
  const shown = useMemo(() => {
    const t = q.trim().toLowerCase();
    return t ? residents.filter((r) => r.fullName.toLowerCase().includes(t)) : residents;
  }, [residents, q]);

  const toggle = (id: string) =>
    onChange(selected.includes(id) ? selected.filter((x) => x !== id) : [...selected, id]);

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Cari nama"
            className="h-10 rounded-2xl border-0 bg-muted pl-9 shadow-none"
          />
        </div>
        <Button
          type="button"
          variant="outline"
          className="h-10 rounded-xl px-3"
          onClick={() =>
            onChange(
              selected.length === residents.length ? [] : residents.map((r) => r.id),
            )
          }
        >
          {selected.length === residents.length ? "Kosongkan" : "Pilih semua"}
        </Button>
      </div>
      <div className="max-h-48 overflow-y-auto rounded-2xl border border-input bg-muted/40 p-1">
        {shown.map((r) => (
          <label
            key={r.id}
            className="flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2 text-sm hover:bg-muted"
          >
            <input
              type="checkbox"
              checked={selected.includes(r.id)}
              onChange={() => toggle(r.id)}
              className="size-4 accent-[var(--primary)]"
            />
            {r.fullName}
          </label>
        ))}
        {shown.length === 0 && (
          <p className="py-4 text-center text-sm text-muted-foreground">Tidak ada nama yang cocok.</p>
        )}
      </div>
      <p className="text-xs text-muted-foreground">{selected.length} penghuni dipilih</p>
    </div>
  );
}

export function ScheduleDialog({
  schedule,
  residents,
  trigger,
}: {
  schedule?: MedicalSchedule;
  residents: SchedulePerson[];
  trigger: React.ReactNode;
}) {
  const initial = (): ScheduleInput =>
    schedule
      ? {
          scheduledAt: toJakartaInput(schedule.scheduledAt),
          facility: schedule.facility,
          kind: schedule.kind,
          notes: schedule.notes ?? "",
          residentIds: schedule.participants.map((p) => p.id),
        }
      : { scheduledAt: "", facility: "", kind: "checkup", notes: "", residentIds: [] };

  const [v, setV] = useState<ScheduleInput>(initial);
  const f = useFormDialog(() => saveScheduleAction(schedule?.id ?? null, v));
  const set = <K extends keyof ScheduleInput>(k: K, val: ScheduleInput[K]) =>
    setV((p) => ({ ...p, [k]: val }));

  function onOpenChange(next: boolean) {
    if (f.pending) return;
    if (next) {
      setV(initial());
      f.setError(null);
    }
    f.setOpen(next);
  }

  // Peserta yang sudah tidak aktif tetap ditampilkan agar tidak hilang diam-diam saat jadwal diubah.
  const options = useMemo(() => {
    const ids = new Set(residents.map((r) => r.id));
    const extra = (schedule?.participants ?? []).filter((p) => !ids.has(p.id));
    return [...residents, ...extra];
  }, [residents, schedule]);

  return (
    <Dialog open={f.open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className={contentClass}>
        <form onSubmit={f.submit} className="grid gap-5">
          <DialogHeader className="pr-8 text-left">
            <DialogTitle className="text-lg font-semibold tracking-tight">
              {schedule ? "Ubah jadwal" : "Tambah jadwal kunjungan"}
            </DialogTitle>
            <DialogDescription>Jadwal panti ke rumah sakit atau klinik. Jam memakai waktu WIB.</DialogDescription>
          </DialogHeader>

          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Tanggal dan jam" htmlFor="s-at" required>
              <Input
                id="s-at"
                type="datetime-local"
                required
                value={v.scheduledAt}
                onChange={(e) => set("scheduledAt", e.target.value)}
                className={inputClass}
              />
            </Field>
            <Field label="Jenis kunjungan" htmlFor="s-kind" required>
              <select
                id="s-kind"
                value={v.kind}
                onChange={(e) => set("kind", e.target.value)}
                className={selectClass}
              >
                {VISIT_KINDS.map((k) => (
                  <option key={k} value={k}>
                    {visitKindLabel[k]}
                  </option>
                ))}
              </select>
            </Field>
          </div>

          <Field label="Rumah sakit / klinik" htmlFor="s-facility" required>
            <Input
              id="s-facility"
              required
              maxLength={150}
              value={v.facility}
              onChange={(e) => set("facility", e.target.value)}
              placeholder="Contoh: RSUD, Klinik Pratama"
              className={inputClass}
            />
          </Field>

          <Field label="Penghuni yang ikut" required>
            <ParticipantPicker
              residents={options}
              selected={v.residentIds}
              onChange={(ids) => set("residentIds", ids)}
            />
          </Field>

          <Field label="Catatan" htmlFor="s-notes" hint="Contoh: berangkat pukul 07.00, bawa kartu BPJS.">
            <textarea
              id="s-notes"
              rows={3}
              value={v.notes}
              onChange={(e) => set("notes", e.target.value)}
              className={textareaClass}
            />
          </Field>

          <FormError message={f.error} />
          <Footer pending={f.pending} onCancel={() => onOpenChange(false)} />
        </form>
      </DialogContent>
    </Dialog>
  );
}
