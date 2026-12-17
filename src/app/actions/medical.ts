"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { authorizeEditor, type ActionResult } from "@/lib/authorize";
import {
  CONDITION_STATUSES,
  conditionStatusLabel,
  scheduleStatusLabel,
  SCHEDULE_STATUSES,
  VISIT_KINDS,
  visitKindLabel,
} from "@/lib/medical";
import type { ConditionStatus, ScheduleStatus, VisitKind } from "@/types/medical";

function refresh() {
  revalidatePath("/", "layout");
}

function parseDate(value: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const d = new Date(`${value}T00:00:00.000Z`);
  return Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== value ? null : d;
}

const clean = (v: string) => v.trim() || null;

// baris detail untuk Riwayat
const conditionDetail = (c: {
  status: ConditionStatus;
  medication: string | null;
  notes: string | null;
  diagnosedAt: Date | null;
}) =>
  `\nStatus: ${conditionStatusLabel[c.status]}\nObat: ${c.medication ?? "-"}\nDidiagnosis: ${c.diagnosedAt?.toISOString().slice(0, 10) ?? "-"}\nCatatan: ${c.notes ?? "-"}`;

const checkupDetail = (c: {
  facility: string | null;
  doctorName: string | null;
  systolic: number | null;
  diastolic: number | null;
  pulse: number | null;
  weightKg: number | null;
  bloodSugar: number | null;
  cholesterol: number | null;
  uricAcid: number | null;
  conclusion: string | null;
}) =>
  `\nTempat: ${c.facility ?? "-"}\nDokter: ${c.doctorName ?? "-"}\nTekanan darah: ${c.systolic ?? "-"}/${c.diastolic ?? "-"} mmHg\nNadi: ${c.pulse ?? "-"} x/menit\nBerat badan: ${c.weightKg ?? "-"} kg\nGula darah: ${c.bloodSugar ?? "-"} mg/dL\nKolesterol: ${c.cholesterol ?? "-"} mg/dL\nAsam urat: ${c.uricAcid ?? "-"} mg/dL\nKesimpulan: ${c.conclusion ?? "-"}`;

async function namaPeserta(ids: string[]) {
  const rows = await prisma.resident.findMany({
    where: { id: { in: ids } },
    select: { fullName: true },
    orderBy: { fullName: "asc" },
  });
  return rows.map((r) => r.fullName).join(", ");
}

/** Angka opsional. Kosong → null. Di luar rentang → pesan galat. */
function numberField(
  raw: string,
  label: string,
  min: number,
  max: number,
  integer: boolean,
): { value: number | null; error?: string } {
  const t = raw.trim().replace(",", ".");
  if (t === "") return { value: null };
  const n = Number(t);
  if (!Number.isFinite(n) || (integer && !Number.isInteger(n)))
    return { value: null, error: `${label} harus berupa angka${integer ? " bulat" : ""}.` };
  if (n < min || n > max) return { value: null, error: `${label} tidak masuk akal (${min}–${max}).` };
  return { value: n };
}

async function logHistory(
  residentId: string,
  summary: string,
  actorId: string,
) {
  const r = await prisma.resident.findUnique({
    where: { id: residentId },
    select: { fullName: true },
  });
  if (!r) return;
  await prisma.historyEntry.create({
    data: { action: "ubah", summary, residentName: r.fullName, residentId, actorId },
  });
}

const wib = (d: Date) =>
  new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: "Asia/Jakarta",
  }).format(d) + " WIB";

/** Catatan riwayat yang tidak terkait satu penghuni (jadwal kunjungan). Tampil di Riwayat dan Laporan. */
async function logSchedule(summary: string, actorId: string) {
  await prisma.historyEntry.create({
    data: { action: "ubah", summary, residentName: "Jadwal medis", actorId },
  });
}

// ---------- Riwayat penyakit ----------

export type ConditionInput = {
  name: string;
  status: string;
  diagnosedAt: string;
  medication: string;
  notes: string;
};

export async function saveConditionAction(
  residentId: string,
  conditionId: string | null,
  input: ConditionInput,
): Promise<ActionResult> {
  const auth = await authorizeEditor();
  if (!auth.ok) return { ok: false, message: auth.error };

  const name = input.name.trim();
  if (!name) return { ok: false, message: "Nama penyakit wajib diisi." };
  if (name.length > 120) return { ok: false, message: "Nama penyakit terlalu panjang." };
  if (!(CONDITION_STATUSES as readonly string[]).includes(input.status))
    return { ok: false, message: "Status tidak valid." };

  let diagnosedAt: Date | null = null;
  if (input.diagnosedAt) {
    diagnosedAt = parseDate(input.diagnosedAt);
    if (!diagnosedAt) return { ok: false, message: "Tanggal didiagnosis tidak valid." };
    if (diagnosedAt > new Date())
      return { ok: false, message: "Tanggal didiagnosis tidak boleh di masa depan." };
  }

  const resident = await prisma.resident.findUnique({ where: { id: residentId } });
  if (!resident) return { ok: false, message: "Data penghuni tidak ditemukan." };

  const data = {
    name,
    status: input.status as ConditionStatus,
    diagnosedAt,
    medication: clean(input.medication),
    notes: clean(input.notes),
  };

  if (conditionId) {
    const exists = await prisma.medicalCondition.findFirst({
      where: { id: conditionId, residentId },
    });
    if (!exists) return { ok: false, message: "Catatan penyakit tidak ditemukan." };
    await prisma.medicalCondition.update({ where: { id: conditionId }, data });
    await logHistory(
      residentId,
      `Medis: riwayat penyakit "${name}" diperbarui${conditionDetail(data)}`,
      auth.user.id,
    );
  } else {
    await prisma.medicalCondition.create({ data: { ...data, residentId } });
    await logHistory(
      residentId,
      `Medis: riwayat penyakit "${name}" ditambahkan${conditionDetail(data)}`,
      auth.user.id,
    );
  }

  refresh();
  return { ok: true };
}

export async function deleteConditionAction(conditionId: string): Promise<ActionResult> {
  const auth = await authorizeEditor();
  if (!auth.ok) return { ok: false, message: auth.error };

  const c = await prisma.medicalCondition.findUnique({ where: { id: conditionId } });
  if (!c) return { ok: false, message: "Catatan penyakit sudah tidak ada." };

  await prisma.medicalCondition.delete({ where: { id: conditionId } });
  await logHistory(
    c.residentId,
    `Medis: riwayat penyakit "${c.name}" dihapus${conditionDetail(c)}`,
    auth.user.id,
  );

  refresh();
  return { ok: true };
}

// ---------- Medical check-up ----------

export type CheckupInput = {
  checkupDate: string;
  facility: string;
  doctorName: string;
  systolic: string;
  diastolic: string;
  pulse: string;
  weightKg: string;
  bloodSugar: string;
  cholesterol: string;
  uricAcid: string;
  conclusion: string;
};

export async function saveCheckupAction(
  residentId: string,
  checkupId: string | null,
  input: CheckupInput,
): Promise<ActionResult> {
  const auth = await authorizeEditor();
  if (!auth.ok) return { ok: false, message: auth.error };

  const checkupDate = parseDate(input.checkupDate);
  if (!checkupDate) return { ok: false, message: "Tanggal check-up wajib diisi dengan benar." };
  if (checkupDate > new Date())
    return { ok: false, message: "Tanggal check-up tidak boleh di masa depan." };

  const systolic = numberField(input.systolic, "Tekanan darah atas", 50, 300, true);
  const diastolic = numberField(input.diastolic, "Tekanan darah bawah", 30, 200, true);
  const pulse = numberField(input.pulse, "Denyut nadi", 20, 250, true);
  const weightKg = numberField(input.weightKg, "Berat badan", 15, 250, false);
  const bloodSugar = numberField(input.bloodSugar, "Gula darah", 20, 800, true);
  const cholesterol = numberField(input.cholesterol, "Kolesterol", 50, 600, true);
  const uricAcid = numberField(input.uricAcid, "Asam urat", 1, 20, false);

  const failed = [systolic, diastolic, pulse, weightKg, bloodSugar, cholesterol, uricAcid].find(
    (f) => f.error,
  );
  if (failed?.error) return { ok: false, message: failed.error };

  if ((systolic.value === null) !== (diastolic.value === null))
    return { ok: false, message: "Isi tekanan darah atas dan bawah sekaligus." };
  if (systolic.value !== null && diastolic.value !== null && systolic.value <= diastolic.value)
    return { ok: false, message: "Tekanan darah atas harus lebih besar dari angka bawah." };

  const resident = await prisma.resident.findUnique({ where: { id: residentId } });
  if (!resident) return { ok: false, message: "Data penghuni tidak ditemukan." };

  const data = {
    checkupDate,
    facility: clean(input.facility),
    doctorName: clean(input.doctorName),
    systolic: systolic.value,
    diastolic: diastolic.value,
    pulse: pulse.value,
    weightKg: weightKg.value,
    bloodSugar: bloodSugar.value,
    cholesterol: cholesterol.value,
    uricAcid: uricAcid.value,
    conclusion: clean(input.conclusion),
  };

  if (checkupId) {
    const exists = await prisma.medicalCheckup.findFirst({ where: { id: checkupId, residentId } });
    if (!exists) return { ok: false, message: "Data check-up tidak ditemukan." };
    await prisma.medicalCheckup.update({ where: { id: checkupId }, data });
    await logHistory(
      residentId,
      `Medis: hasil check-up ${input.checkupDate} diperbarui${checkupDetail(data)}`,
      auth.user.id,
    );
  } else {
    await prisma.medicalCheckup.create({ data: { ...data, residentId } });
    await logHistory(
      residentId,
      `Medis: hasil check-up ${input.checkupDate} dicatat${checkupDetail(data)}`,
      auth.user.id,
    );
  }

  refresh();
  return { ok: true };
}

export async function deleteCheckupAction(checkupId: string): Promise<ActionResult> {
  const auth = await authorizeEditor();
  if (!auth.ok) return { ok: false, message: auth.error };

  const c = await prisma.medicalCheckup.findUnique({ where: { id: checkupId } });
  if (!c) return { ok: false, message: "Data check-up sudah tidak ada." };

  await prisma.medicalCheckup.delete({ where: { id: checkupId } });
  await logHistory(
    c.residentId,
    `Medis: hasil check-up ${c.checkupDate.toISOString().slice(0, 10)} dihapus${checkupDetail(c)}`,
    auth.user.id,
  );

  refresh();
  return { ok: true };
}

// ---------- Jadwal rumah sakit / klinik ----------

export type ScheduleInput = {
  scheduledAt: string; // "YYYY-MM-DDTHH:mm" dalam WIB
  facility: string;
  kind: string;
  notes: string;
  residentIds: string[];
};

export async function saveScheduleAction(
  scheduleId: string | null,
  input: ScheduleInput,
): Promise<ActionResult> {
  const auth = await authorizeEditor();
  if (!auth.ok) return { ok: false, message: auth.error };

  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(input.scheduledAt))
    return { ok: false, message: "Tanggal dan jam wajib diisi." };
  const scheduledAt = new Date(`${input.scheduledAt}:00+07:00`);
  if (Number.isNaN(scheduledAt.getTime()))
    return { ok: false, message: "Tanggal dan jam tidak valid." };

  const facility = input.facility.trim();
  if (!facility) return { ok: false, message: "Nama rumah sakit atau klinik wajib diisi." };
  if (facility.length > 150) return { ok: false, message: "Nama tempat terlalu panjang." };

  if (!(VISIT_KINDS as readonly string[]).includes(input.kind))
    return { ok: false, message: "Jenis kunjungan tidak valid." };

  const ids = [...new Set(input.residentIds)];
  if (ids.length === 0) return { ok: false, message: "Pilih minimal satu penghuni yang ikut." };
  const found = await prisma.resident.count({ where: { id: { in: ids } } });
  if (found !== ids.length) return { ok: false, message: "Ada penghuni yang tidak ditemukan." };

  const base = {
    scheduledAt,
    facility,
    kind: input.kind as VisitKind,
    notes: clean(input.notes),
  };

  if (scheduleId) {
    const exists = await prisma.medicalSchedule.findUnique({ where: { id: scheduleId } });
    if (!exists) return { ok: false, message: "Jadwal tidak ditemukan." };
    await prisma.$transaction([
      prisma.medicalSchedule.update({ where: { id: scheduleId }, data: base }),
      prisma.medicalScheduleResident.deleteMany({ where: { scheduleId } }),
      prisma.medicalScheduleResident.createMany({
        data: ids.map((residentId) => ({ scheduleId, residentId })),
      }),
    ]);
    await logSchedule(
      `Jadwal: ${visitKindLabel[base.kind]} di ${facility}, ${wib(scheduledAt)} (${ids.length} penghuni) diperbarui\nPeserta: ${await namaPeserta(ids)}\nCatatan: ${base.notes ?? "-"}`,
      auth.user.id,
    );
  } else {
    await prisma.medicalSchedule.create({
      data: {
        ...base,
        participants: { create: ids.map((residentId) => ({ residentId })) },
      },
    });
    await logSchedule(
      `Jadwal: ${visitKindLabel[base.kind]} di ${facility}, ${wib(scheduledAt)} (${ids.length} penghuni) ditambahkan\nPeserta: ${await namaPeserta(ids)}\nCatatan: ${base.notes ?? "-"}`,
      auth.user.id,
    );
  }

  refresh();
  return { ok: true };
}

export async function setScheduleStatusAction(
  scheduleId: string,
  status: ScheduleStatus,
): Promise<ActionResult> {
  const auth = await authorizeEditor();
  if (!auth.ok) return { ok: false, message: auth.error };
  if (!(SCHEDULE_STATUSES as readonly string[]).includes(status))
    return { ok: false, message: "Status tidak valid." };

  const exists = await prisma.medicalSchedule.findUnique({ where: { id: scheduleId } });
  if (!exists) return { ok: false, message: "Jadwal tidak ditemukan." };

  await prisma.medicalSchedule.update({ where: { id: scheduleId }, data: { status } });
  const verb = { selesai: "ditandai selesai", batal: "dibatalkan", terjadwal: "dijadwalkan ulang" }[status];
  await logSchedule(
    `Jadwal: ${visitKindLabel[exists.kind]} di ${exists.facility}, ${wib(exists.scheduledAt)} ${verb}\nStatus: ${scheduleStatusLabel[exists.status]} → ${scheduleStatusLabel[status]}`,
    auth.user.id,
  );
  refresh();
  return { ok: true };
}

export async function deleteScheduleAction(scheduleId: string): Promise<ActionResult> {
  const auth = await authorizeEditor();
  if (!auth.ok) return { ok: false, message: auth.error };

  const exists = await prisma.medicalSchedule.findUnique({ where: { id: scheduleId } });
  if (!exists) return { ok: false, message: "Jadwal sudah tidak ada." };

  await prisma.medicalSchedule.delete({ where: { id: scheduleId } });
  await logSchedule(
    `Jadwal: ${visitKindLabel[exists.kind]} di ${exists.facility}, ${wib(exists.scheduledAt)} dihapus\nCatatan: ${exists.notes ?? "-"}`,
    auth.user.id,
  );
  refresh();
  return { ok: true };
}
