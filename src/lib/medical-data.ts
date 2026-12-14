import { prisma } from "@/lib/prisma";
import type {
  MedicalCheckup,
  MedicalCondition,
  MedicalSchedule,
  RecentCheckup,
} from "@/types/medical";

const iso = (d: Date) => d.toISOString().slice(0, 10);

type CheckupRow = Awaited<ReturnType<typeof prisma.medicalCheckup.findMany>>[number];

function toCheckup(c: CheckupRow): MedicalCheckup {
  return {
    id: c.id,
    residentId: c.residentId,
    checkupDate: iso(c.checkupDate),
    facility: c.facility,
    doctorName: c.doctorName,
    systolic: c.systolic,
    diastolic: c.diastolic,
    pulse: c.pulse,
    weightKg: c.weightKg,
    bloodSugar: c.bloodSugar,
    cholesterol: c.cholesterol,
    uricAcid: c.uricAcid,
    conclusion: c.conclusion,
  };
}

export async function getResidentConditions(residentId: string): Promise<MedicalCondition[]> {
  const rows = await prisma.medicalCondition.findMany({
    where: { residentId },
    orderBy: [{ createdAt: "desc" }],
  });
  const order = { aktif: 0, terkontrol: 1, sembuh: 2 } as const;
  return rows
    .map((c) => ({
      id: c.id,
      residentId: c.residentId,
      name: c.name,
      status: c.status,
      diagnosedAt: c.diagnosedAt ? iso(c.diagnosedAt) : null,
      medication: c.medication,
      notes: c.notes,
    }))
    .sort((a, b) => order[a.status] - order[b.status]);
}

export async function getResidentCheckups(residentId: string): Promise<MedicalCheckup[]> {
  const rows = await prisma.medicalCheckup.findMany({
    where: { residentId },
    orderBy: { checkupDate: "desc" },
  });
  return rows.map(toCheckup);
}

export async function getRecentCheckups(limit = 6): Promise<RecentCheckup[]> {
  const rows = await prisma.medicalCheckup.findMany({
    orderBy: [{ checkupDate: "desc" }, { createdAt: "desc" }],
    take: limit,
    include: { resident: { select: { fullName: true } } },
  });
  return rows.map((c) => ({ ...toCheckup(c), residentName: c.resident.fullName }));
}

export async function getSchedules(): Promise<MedicalSchedule[]> {
  const rows = await prisma.medicalSchedule.findMany({
    orderBy: { scheduledAt: "asc" },
    include: {
      participants: {
        include: { resident: { select: { id: true, fullName: true } } },
      },
    },
  });
  const now = Date.now();
  return rows.map((s) => ({
    id: s.id,
    upcoming: s.status === "terjadwal" && s.scheduledAt.getTime() >= now,
    scheduledAt: s.scheduledAt.toISOString(),
    facility: s.facility,
    kind: s.kind,
    status: s.status,
    notes: s.notes,
    participants: s.participants
      .map((p) => p.resident)
      .sort((a, b) => a.fullName.localeCompare(b.fullName, "id")),
  }));
}

export async function getUpcomingSchedules(limit = 3): Promise<MedicalSchedule[]> {
  const all = await getSchedules();
  return all.filter((s) => s.upcoming).slice(0, limit);
}

/** Daftar penghuni aktif untuk pilihan peserta jadwal. */
export async function getResidentOptions() {
  return prisma.resident.findMany({
    where: { status: "aktif" },
    orderBy: { fullName: "asc" },
    select: { id: true, fullName: true },
  });
}

export interface MedicalSummary {
  upcoming: number;
  checkups90: number;
  needCheckup: number; // penghuni aktif tanpa check-up dalam 6 bulan terakhir
  activeConditions: number;
  topConditions: { name: string; count: number }[];
}

export async function getMedicalSummary(): Promise<MedicalSummary> {
  const now = new Date();
  const d90 = new Date(now.getTime() - 90 * 86400000);
  const d180 = new Date(now.getTime() - 180 * 86400000);

  const [upcoming, checkups90, activeResidents, lastCheckups, conditions] = await Promise.all([
    prisma.medicalSchedule.count({
      where: { status: "terjadwal", scheduledAt: { gte: now } },
    }),
    prisma.medicalCheckup.count({ where: { checkupDate: { gte: d90 } } }),
    prisma.resident.findMany({ where: { status: "aktif" }, select: { id: true } }),
    prisma.medicalCheckup.groupBy({ by: ["residentId"], _max: { checkupDate: true } }),
    prisma.medicalCondition.findMany({
      where: { status: { not: "sembuh" }, resident: { status: "aktif" } },
      select: { name: true },
    }),
  ]);

  const recent = new Set(
    lastCheckups
      .filter((c) => c._max.checkupDate && c._max.checkupDate >= d180)
      .map((c) => c.residentId),
  );
  const needCheckup = activeResidents.filter((r) => !recent.has(r.id)).length;

  const counts = new Map<string, { name: string; count: number }>();
  for (const c of conditions) {
    const key = c.name.trim().toLowerCase();
    const cur = counts.get(key);
    if (cur) cur.count++;
    else counts.set(key, { name: c.name.trim(), count: 1 });
  }
  const topConditions = [...counts.values()].sort((a, b) => b.count - a.count).slice(0, 6);

  return {
    upcoming,
    checkups90,
    needCheckup,
    activeConditions: conditions.length,
    topConditions,
  };
}
