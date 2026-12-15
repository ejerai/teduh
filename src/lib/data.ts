import { prisma } from "@/lib/prisma";
import type { HistoryEntry } from "@/types/history";
import type { Resident } from "@/types/resident";
import type { CareRecord, FinancialTransaction } from "@/types/transaction";
import type { StaffMember } from "@/types/user";

const iso = (d: Date) => d.toISOString().slice(0, 10);

type ResidentRow = Awaited<ReturnType<typeof prisma.resident.findMany>>[number];

function toResident(
  r: ResidentRow,
  documentCount: number,
  roomName: string | null,
): Resident {
  return {
    id: r.id,
    fullName: r.fullName,
    nickname: r.nickname,
    gender: r.gender,
    birthDate: iso(r.birthDate),
    clothingSize: r.clothingSize,
    admissionDate: r.admissionDate ? iso(r.admissionDate) : null,
    admissionApprox: r.admissionApprox,
    referral: r.referral,
    mobility: r.mobility,
    healthNotes: r.healthNotes,
    status: r.status,
    documentCount,
    roomName,
  };
}

export async function getResidents(): Promise<Resident[]> {
  const rows = await prisma.resident.findMany({
    orderBy: { fullName: "asc" },
    include: {
      _count: { select: { documents: true } },
      kamar: { select: { name: true } },
    },
  });
  return rows.map((r) =>
    toResident(r, r._count.documents, r.status === "aktif" ? (r.kamar?.name ?? null) : null),
  );
}

export async function getResident(id: string): Promise<Resident | null> {
  const r = await prisma.resident.findUnique({
    where: { id },
    include: {
      _count: { select: { documents: true } },
      kamar: { select: { name: true } },
    },
  });
  return r
    ? toResident(r, r._count.documents, r.status === "aktif" ? (r.kamar?.name ?? null) : null)
    : null;
}

export async function getHistory(limit = 300): Promise<HistoryEntry[]> {
  const rows = await prisma.historyEntry.findMany({
    orderBy: { createdAt: "desc" },
    take: limit,
    include: { actor: { select: { name: true, role: true } } },
  });
  return rows.map((h) => ({
    id: h.id,
    residentId: h.residentId,
    residentName: h.residentName,
    action: h.action,
    summary: h.summary,
    actor: h.actor.name,
    role: h.actor.role,
    timestamp: h.createdAt.toISOString(),
  }));
}

export async function getStaff(): Promise<StaffMember[]> {
  const rows = await prisma.user.findMany({ orderBy: { createdAt: "asc" } });
  return rows.map((u) => ({
    id: u.id,
    name: u.name,
    email: u.email,
    role: u.role,
    active: u.active,
  }));
}

function daysAgo(days: number) {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d;
}

function dateOnly(d: Date) {
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
}

async function seedDummyFinancials() {
  const admin = await prisma.user.findFirst({ where: { role: "admin" } });
  if (!admin) return;
  const residents = await prisma.resident.findMany({
    where: { status: "aktif" },
    take: 10,
    orderBy: { fullName: "asc" },
  });

  const data: NonNullable<Parameters<typeof prisma.financialTransaction.createMany>[0]>["data"] = [
    // Iuran penghuni (pemasukan)
    ...residents.slice(0, 6).map((r, i) => ({
      type: "pemasukan" as const,
      category: "iuran_penghuni" as const,
      amount: 500_000,
      description: `Iuran bulan November — ${r.fullName}`,
      counterparty: null,
      paymentMethod: (i % 2 === 0 ? "tunai" : "transfer") as "tunai" | "transfer",
      status: "lunas" as const,
      transactionDate: dateOnly(daysAgo(25 - i)),
      residentId: r.id,
      recordedById: admin.id,
    })),
    // Donasi (pemasukan)
    {
      type: "pemasukan" as const,
      category: "donasi" as const,
      amount: 2_000_000,
      description: "Donasi rutin Yayasan Kasih Mulia",
      counterparty: "Yayasan Kasih Mulia",
      paymentMethod: "transfer" as const,
      status: "lunas" as const,
      transactionDate: dateOnly(daysAgo(20)),
      residentId: null,
      recordedById: admin.id,
    },
    {
      type: "pemasukan" as const,
      category: "donasi" as const,
      amount: 500_000,
      description: "Donasi tunai dari jemaat Minggu",
      counterparty: "Jemaat GKI Serpong",
      paymentMethod: "tunai" as const,
      status: "lunas" as const,
      transactionDate: dateOnly(daysAgo(14)),
      residentId: null,
      recordedById: admin.id,
    },
    {
      type: "pemasukan" as const,
      category: "donasi" as const,
      amount: 1_500_000,
      description: "Sumbangan via QRIS acara bakti sosial",
      counterparty: "Alumni SMA 5 Jakarta",
      paymentMethod: "qris" as const,
      status: "lunas" as const,
      transactionDate: dateOnly(daysAgo(7)),
      residentId: null,
      recordedById: admin.id,
    },
    // Pengeluaran operasional
    {
      type: "pengeluaran" as const,
      category: "operasional" as const,
      amount: 3_200_000,
      description: "Belanja bahan makanan 2 minggu",
      counterparty: "Toko Sejahtera",
      paymentMethod: "tunai" as const,
      status: "lunas" as const,
      transactionDate: dateOnly(daysAgo(22)),
      residentId: null,
      recordedById: admin.id,
    },
    {
      type: "pengeluaran" as const,
      category: "operasional" as const,
      amount: 850_000,
      description: "Pembayaran listrik & air bulan November",
      counterparty: "PLN & PDAM",
      paymentMethod: "transfer" as const,
      status: "lunas" as const,
      transactionDate: dateOnly(daysAgo(18)),
      residentId: null,
      recordedById: admin.id,
    },
    {
      type: "pengeluaran" as const,
      category: "operasional" as const,
      amount: 450_000,
      description: "Pembelian alat kebersihan & sabun cuci",
      counterparty: "Alfamart",
      paymentMethod: "qris" as const,
      status: "lunas" as const,
      transactionDate: dateOnly(daysAgo(10)),
      residentId: null,
      recordedById: admin.id,
    },
    // Pengeluaran obat & kesehatan
    {
      type: "pengeluaran" as const,
      category: "obat_kesehatan" as const,
      amount: 375_000,
      description: "Pembelian obat rutin (Amlodipine, Metformin)",
      counterparty: "Apotek Kimia Farma",
      paymentMethod: "tunai" as const,
      status: "lunas" as const,
      transactionDate: dateOnly(daysAgo(15)),
      residentId: residents[0]?.id ?? null,
      recordedById: admin.id,
    },
    {
      type: "pengeluaran" as const,
      category: "obat_kesehatan" as const,
      amount: 250_000,
      description: "Pembelian popok dewasa 1 pak",
      counterparty: "Apotek Guardian",
      paymentMethod: "transfer" as const,
      status: "lunas" as const,
      transactionDate: dateOnly(daysAgo(12)),
      residentId: residents[1]?.id ?? null,
      recordedById: admin.id,
    },
    // Kebutuhan penghuni
    {
      type: "pengeluaran" as const,
      category: "kebutuhan_penghuni" as const,
      amount: 180_000,
      description: "Pembelian sandal & handuk baru",
      counterparty: "Toko Matahari",
      paymentMethod: "tunai" as const,
      status: "lunas" as const,
      transactionDate: dateOnly(daysAgo(8)),
      residentId: residents[2]?.id ?? null,
      recordedById: admin.id,
    },
    // Pending
    {
      type: "pemasukan" as const,
      category: "iuran_penghuni" as const,
      amount: 500_000,
      description: `Iuran bulan November — ${residents[7]?.fullName ?? "penghuni"}`,
      counterparty: null,
      paymentMethod: "transfer" as const,
      status: "pending" as const,
      transactionDate: dateOnly(daysAgo(5)),
      residentId: residents[7]?.id ?? null,
      recordedById: admin.id,
    },
    {
      type: "pengeluaran" as const,
      category: "lainnya" as const,
      amount: 600_000,
      description: "Perbaikan kunci pintu kamar P-02 & W-01",
      counterparty: "Tukang Adi",
      paymentMethod: "tunai" as const,
      status: "pending" as const,
      transactionDate: dateOnly(daysAgo(2)),
      residentId: null,
      recordedById: admin.id,
    },
  ];

  await prisma.financialTransaction.createMany({ data });
}

async function seedDummyCareRecords() {
  const admin = await prisma.user.findFirst({ where: { role: "admin" } });
  if (!admin) return;
  const residents = await prisma.resident.findMany({
    where: { status: "aktif" },
    take: 8,
    orderBy: { fullName: "asc" },
  });
  if (residents.length === 0) return;

  const data: NonNullable<Parameters<typeof prisma.careRecord.createMany>[0]>["data"] = [
    {
      type: "pemeriksaan" as const,
      title: "Cek tensi & gula darah pagi",
      notes: "Kondisi stabil, tidak ada keluhan",
      vitals: "TD 130/85, GDS 142 mg/dL",
      medication: null,
      visitorName: null,
      cost: null,
      occurredAt: daysAgo(20),
      residentId: residents[0].id,
      recordedById: admin.id,
    },
    {
      type: "pemeriksaan" as const,
      title: "Pemeriksaan rutin mingguan",
      notes: "Suhu sedikit tinggi, disarankan istirahat",
      vitals: "TD 125/80, Suhu 37.5°C",
      medication: "Paracetamol 500mg",
      visitorName: null,
      cost: null,
      occurredAt: daysAgo(18),
      residentId: residents[1].id,
      recordedById: admin.id,
    },
    {
      type: "pemberian_obat" as const,
      title: "Pemberian obat pagi rutin",
      notes: "Obat diminum setelah sarapan, kondisi baik",
      vitals: "TD 140/90",
      medication: "Amlodipine 5mg, Metformin 500mg",
      visitorName: null,
      cost: null,
      occurredAt: daysAgo(15),
      residentId: residents[0].id,
      recordedById: admin.id,
    },
    {
      type: "pemberian_obat" as const,
      title: "Pemberian salep luka kaki",
      notes: "Luka di telapak kaki kiri mulai mengering",
      vitals: null,
      medication: "Betadine, salep Bioplacenton",
      visitorName: null,
      cost: 35_000,
      occurredAt: daysAgo(14),
      residentId: residents[3].id,
      recordedById: admin.id,
    },
    {
      type: "kunjungan" as const,
      title: "Kunjungan anak & cucu",
      notes: "Suasana hati membaik setelah kunjungan",
      vitals: null,
      medication: null,
      visitorName: "Budi Santoso (anak)",
      cost: null,
      occurredAt: daysAgo(12),
      residentId: residents[2].id,
      recordedById: admin.id,
    },
    {
      type: "kunjungan" as const,
      title: "Kunjungan keponakan dari Bandung",
      notes: "Membawakan buah dan baju baru",
      vitals: null,
      medication: null,
      visitorName: "Siti Nurhaliza (keponakan)",
      cost: null,
      occurredAt: daysAgo(10),
      residentId: residents[4].id,
      recordedById: admin.id,
    },
    {
      type: "pemeriksaan" as const,
      title: "Kontrol lanjutan dari klinik Sehat Sentosa",
      notes: "Hasil lab semua normal, lanjut obat yang sama",
      vitals: "TD 120/80, GDS 110 mg/dL, Kolesterol 190",
      medication: "Simvastatin 10mg (lanjut)",
      visitorName: "dr. Rahmat (klinik)",
      cost: 150_000,
      occurredAt: daysAgo(9),
      residentId: residents[5].id,
      recordedById: admin.id,
    },
    {
      type: "izin_keluar" as const,
      title: "Izin keluar kontrol mata ke RS Mata Nusantara",
      notes: "Diantar petugas panti, kembali pukul 14.00",
      vitals: null,
      medication: null,
      visitorName: null,
      cost: 200_000,
      occurredAt: daysAgo(7),
      residentId: residents[6].id,
      recordedById: admin.id,
    },
    {
      type: "pemberian_obat" as const,
      title: "Pemberian obat malam (insomnia ringan)",
      notes: "Tidur lebih nyenyak setelah dosis disesuaikan",
      vitals: null,
      medication: "Alprazolam 0.25mg",
      visitorName: null,
      cost: null,
      occurredAt: daysAgo(5),
      residentId: residents[1].id,
      recordedById: admin.id,
    },
    {
      type: "pemeriksaan" as const,
      title: "Cek tensi sore hari",
      notes: "Tensi stabil, tidak perlu penyesuaian obat",
      vitals: "TD 128/82",
      medication: null,
      visitorName: null,
      cost: null,
      occurredAt: daysAgo(3),
      residentId: residents[0].id,
      recordedById: admin.id,
    },
    {
      type: "kunjungan" as const,
      title: "Kunjungan relawan gereja",
      notes: "Ibadah bersama dan doa di aula",
      vitals: null,
      medication: null,
      visitorName: "Tim Pelayanan GKI Serpong",
      cost: null,
      occurredAt: daysAgo(2),
      residentId: residents[7 % residents.length].id,
      recordedById: admin.id,
    },
    {
      type: "izin_keluar" as const,
      title: "Izin pulang bermalam ke rumah anak",
      notes: "Dijemput anak, rencana kembali besok sore",
      vitals: null,
      medication: null,
      visitorName: "Dewi Kartika (anak)",
      cost: null,
      occurredAt: daysAgo(1),
      residentId: residents[4].id,
      recordedById: admin.id,
    },
  ];

  await prisma.careRecord.createMany({ data });
}

export async function getFinancialTransactions(
  limit = 300,
): Promise<FinancialTransaction[]> {
  const count = await prisma.financialTransaction.count();
  if (count === 0) {
    
  }

  const rows = await prisma.financialTransaction.findMany({
    orderBy: [{ transactionDate: "desc" }, { createdAt: "desc" }],
    take: limit,
    include: {
      resident: { select: { fullName: true } },
      recordedBy: { select: { name: true } },
    },
  });

  return rows.map((t) => ({
    id: t.id,
    type: t.type,
    category: t.category,
    amount: t.amount,
    description: t.description,
    counterparty: t.counterparty,
    paymentMethod: t.paymentMethod,
    status: t.status,
    transactionDate: iso(t.transactionDate),
    residentId: t.residentId,
    residentName: t.resident?.fullName ?? null,
    recordedBy: t.recordedBy.name,
    createdAt: t.createdAt.toISOString(),
  }));
}

export async function getCareRecords(limit = 300): Promise<CareRecord[]> {
  const count = await prisma.careRecord.count();
  if (count === 0) {
    
  }

  const rows = await prisma.careRecord.findMany({
    orderBy: [{ occurredAt: "desc" }, { createdAt: "desc" }],
    take: limit,
    include: {
      resident: { select: { fullName: true } },
      recordedBy: { select: { name: true } },
    },
  });

  return rows.map((c) => ({
    id: c.id,
    type: c.type,
    title: c.title,
    notes: c.notes,
    vitals: c.vitals,
    medication: c.medication,
    visitorName: c.visitorName,
    cost: c.cost,
    occurredAt: c.occurredAt.toISOString(),
    residentId: c.residentId,
    residentName: c.resident.fullName,
    recordedBy: c.recordedBy.name,
    createdAt: c.createdAt.toISOString(),
  }));
}
