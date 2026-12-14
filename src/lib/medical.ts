import type {
  ConditionStatus,
  MedicalCheckup,
  ScheduleStatus,
  VisitKind,
} from "@/types/medical";
import type { Gender } from "@/types/resident";

export const conditionStatusLabel: Record<ConditionStatus, string> = {
  aktif: "Aktif",
  terkontrol: "Terkontrol",
  sembuh: "Sembuh",
};

export const visitKindLabel: Record<VisitKind, string> = {
  checkup: "Medical check-up",
  kontrol: "Kontrol rutin",
  vaksin: "Vaksin",
  tindakan: "Tindakan",
  lainnya: "Lainnya",
};

export const scheduleStatusLabel: Record<ScheduleStatus, string> = {
  terjadwal: "Terjadwal",
  selesai: "Selesai",
  batal: "Dibatalkan",
};

export const CONDITION_STATUSES = ["aktif", "terkontrol", "sembuh"] as const;
export const VISIT_KINDS = ["checkup", "kontrol", "vaksin", "tindakan", "lainnya"] as const;
export const SCHEDULE_STATUSES = ["terjadwal", "selesai", "batal"] as const;

export type Tone = "ok" | "warn" | "low";

/**
 * Penanda warna hasil check-up. Hanya panduan umum untuk memudahkan membaca angka,
 * bukan diagnosis. Keputusan tetap di tangan dokter.
 */
export function bloodPressureTone(sys: number | null, dia: number | null): Tone | null {
  if (sys == null || dia == null) return null;
  if (sys >= 140 || dia >= 90) return "warn";
  if (sys < 90 || dia < 60) return "low";
  return "ok";
}

export function pulseTone(v: number | null): Tone | null {
  if (v == null) return null;
  if (v > 100) return "warn";
  if (v < 60) return "low";
  return "ok";
}

export function bloodSugarTone(v: number | null): Tone | null {
  if (v == null) return null;
  if (v >= 200) return "warn";
  if (v < 70) return "low";
  return "ok";
}

export function cholesterolTone(v: number | null): Tone | null {
  if (v == null) return null;
  return v >= 240 ? "warn" : "ok";
}

export function uricAcidTone(v: number | null, gender: Gender): Tone | null {
  if (v == null) return null;
  return v > (gender === "L" ? 7 : 6) ? "warn" : "ok";
}

export const toneClass: Record<Tone, string> = {
  ok: "text-foreground",
  warn: "text-amber-700 dark:text-amber-300",
  low: "text-sky-700 dark:text-sky-300",
};

export function bloodPressureText(c: Pick<MedicalCheckup, "systolic" | "diastolic">) {
  return c.systolic != null && c.diastolic != null ? `${c.systolic}/${c.diastolic}` : null;
}

/** Angka desimal gaya Indonesia: 5.6 → "5,6". */
export function num(v: number | null, digits = 0) {
  if (v == null) return "-";
  return v.toLocaleString("id-ID", { maximumFractionDigits: digits });
}

/** Tanggal "YYYY-MM-DD" hari ini di zona Jakarta (untuk nilai awal input date). */
export function todayJakarta() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(new Date());
}

/** ISO UTC → nilai untuk <input type="datetime-local"> dalam WIB. */
export function toJakartaInput(iso: string) {
  const parts = new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
  return parts.replace(" ", "T");
}
