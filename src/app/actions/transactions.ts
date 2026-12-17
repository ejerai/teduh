"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";
import { formatRupiah } from "@/lib/format";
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
import type {
  CareType,
  PaymentMethod,
  PaymentStatus,
  TransactionCategory,
  TransactionType,
} from "@/types/transaction";

export type TransactionActionState = {
  ok?: boolean;
  message?: string;
  errors?: Partial<Record<string, string>>;
};

const text = (fd: FormData, key: string) => String(fd.get(key) ?? "").trim();
const optional = (fd: FormData, key: string) => text(fd, key) || null;

function parseDate(value: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const d = new Date(`${value}T00:00:00.000Z`);
  return Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== value ? null : d;
}

function parseDateTime(value: string): Date | null {
  if (!value) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

function parsePositiveInt(value: string): number | null {
  const cleaned = value.replace(/[^\d]/g, "");
  if (!cleaned) return null;
  const n = Number(cleaned);
  return Number.isSafeInteger(n) && n > 0 ? n : null;
}

async function requireFinancialAccess() {
  const user = await getSession();
  if (!user) return { error: "Sesi berakhir. Silakan masuk lagi." } as const;
  if (user.role === "pengasuh") {
    return { error: "Peran Pengasuh tidak dapat mengubah transaksi keuangan." } as const;
  }
  return { user } as const;
}

async function requireStaffAccess() {
  const user = await getSession();
  if (!user) return { error: "Sesi berakhir. Silakan masuk lagi." } as const;
  return { user } as const;
}

// baris detail untuk Riwayat
const wibText = (d: Date) =>
  new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: "Asia/Jakarta",
  }).format(d) + " WIB";

const financialDetail = (
  d: {
    category: TransactionCategory;
    paymentMethod: PaymentMethod;
    status: PaymentStatus;
    transactionDate: Date;
    counterparty: string | null;
  },
  residentName: string | null | undefined,
) =>
  `\nKategori: ${transactionCategoryLabel[d.category]}\nMetode: ${paymentMethodLabel[d.paymentMethod]}\nStatus: ${paymentStatusLabel[d.status]}\nTanggal: ${d.transactionDate.toISOString().slice(0, 10)}\nPihak terkait: ${d.counterparty ?? "-"}\nPenghuni: ${residentName ?? "-"}`;

const careDetail = (d: {
  occurredAt: Date;
  notes: string | null;
  vitals: string | null;
  medication: string | null;
  visitorName: string | null;
  cost: number | null;
}) =>
  `\nWaktu: ${wibText(d.occurredAt)}\nCatatan: ${d.notes ?? "-"}\nTanda vital: ${d.vitals ?? "-"}\nObat: ${d.medication ?? "-"}\nPengunjung: ${d.visitorName ?? "-"}\nBiaya: ${d.cost ? formatRupiah(d.cost) : "-"}`;

function refresh() {
  revalidatePath("/", "layout");
}

function parseFinancial(fd: FormData) {
  const errors: Record<string, string> = {};

  const type = text(fd, "type");
  if (!(TRANSACTION_TYPES as readonly string[]).includes(type)) {
    errors.type = "Pilih jenis transaksi.";
  }

  const category = text(fd, "category");
  if (!(TRANSACTION_CATEGORIES as readonly string[]).includes(category)) {
    errors.category = "Pilih kategori transaksi.";
  }

  const amount = parsePositiveInt(text(fd, "amount"));
  if (!amount) {
    errors.amount = "Nominal harus lebih dari 0.";
  }

  const description = text(fd, "description");
  if (!description) {
    errors.description = "Keterangan wajib diisi.";
  }

  const paymentMethod = text(fd, "paymentMethod") || "tunai";
  if (!(PAYMENT_METHODS as readonly string[]).includes(paymentMethod)) {
    errors.paymentMethod = "Metode pembayaran tidak valid.";
  }

  const status = text(fd, "status") || "lunas";
  if (!(PAYMENT_STATUSES as readonly string[]).includes(status)) {
    errors.status = "Status pembayaran tidak valid.";
  }

  const transactionDate = parseDate(text(fd, "transactionDate"));
  if (!transactionDate) {
    errors.transactionDate = "Tanggal transaksi wajib diisi.";
  }

  if (Object.keys(errors).length > 0) {
    return { errors };
  }

  return {
    data: {
      type: type as TransactionType,
      category: category as TransactionCategory,
      amount: amount as number,
      description,
      counterparty: optional(fd, "counterparty"),
      paymentMethod: paymentMethod as PaymentMethod,
      status: status as PaymentStatus,
      transactionDate: transactionDate as Date,
      residentId: optional(fd, "residentId"),
    },
  };
}

export async function createFinancialTransactionAction(
  _prev: TransactionActionState,
  formData: FormData,
): Promise<TransactionActionState> {
  const auth = await requireFinancialAccess();
  if ("error" in auth) return { message: auth.error };

  const { data, errors } = parseFinancial(formData);
  if (!data) return { errors, message: "Periksa kembali isian yang ditandai." };

  const resident = data.residentId
    ? await prisma.resident.findUnique({
        where: { id: data.residentId },
        select: { id: true, fullName: true },
      })
    : null;

  await prisma.$transaction(async (tx) => {
    await tx.financialTransaction.create({
      data: {
        ...data,
        residentId: resident?.id ?? null,
        recordedById: auth.user.id,
      },
    });

    await tx.historyEntry.create({
      data: {
        action: "transaksi",
        summary: `${transactionTypeLabel[data.type]} ${formatRupiah(data.amount)} — ${data.description}${financialDetail(data, resident?.fullName)}`,
        residentName: resident?.fullName ?? data.counterparty ?? "Kas Panti",
        residentId: resident?.id ?? null,
        actorId: auth.user.id,
      },
    });
  });

  refresh();
  return { ok: true, message: "Transaksi keuangan berhasil dicatat." };
}

export async function updateFinancialTransactionAction(
  id: string,
  _prev: TransactionActionState,
  formData: FormData,
): Promise<TransactionActionState> {
  const auth = await requireFinancialAccess();
  if ("error" in auth) return { message: auth.error };

  const existing = await prisma.financialTransaction.findUnique({ where: { id } });
  if (!existing) return { message: "Transaksi tidak ditemukan." };

  const { data, errors } = parseFinancial(formData);
  if (!data) return { errors, message: "Periksa kembali isian yang ditandai." };

  const resident = data.residentId
    ? await prisma.resident.findUnique({
        where: { id: data.residentId },
        select: { id: true, fullName: true },
      })
    : null;

  await prisma.$transaction(async (tx) => {
    await tx.financialTransaction.update({
      where: { id },
      data: {
        ...data,
        residentId: resident?.id ?? null,
      },
    });

    await tx.historyEntry.create({
      data: {
        action: "transaksi",
        summary: `Perbarui transaksi ${transactionTypeLabel[data.type]} ${formatRupiah(data.amount)} — ${data.description}\nNominal sebelumnya: ${formatRupiah(existing.amount)}${financialDetail(data, resident?.fullName)}`,
        residentName: resident?.fullName ?? data.counterparty ?? "Kas Panti",
        residentId: resident?.id ?? null,
        actorId: auth.user.id,
      },
    });
  });

  refresh();
  return { ok: true, message: "Transaksi keuangan diperbarui." };
}

export async function deleteFinancialTransactionAction(
  id: string,
): Promise<TransactionActionState> {
  const auth = await requireFinancialAccess();
  if ("error" in auth) return { message: auth.error };

  const existing = await prisma.financialTransaction.findUnique({
    where: { id },
    include: { resident: { select: { fullName: true } } },
  });
  if (!existing) return { message: "Transaksi tidak ditemukan." };

  await prisma.$transaction(async (tx) => {
    await tx.financialTransaction.delete({ where: { id } });
    await tx.historyEntry.create({
      data: {
        action: "transaksi",
        summary: `Hapus transaksi ${transactionTypeLabel[existing.type]} ${formatRupiah(existing.amount)} — ${existing.description}${financialDetail(existing, existing.resident?.fullName)}`,
        residentName: existing.resident?.fullName ?? existing.counterparty ?? "Kas Panti",
        residentId: existing.residentId,
        actorId: auth.user.id,
      },
    });
  });

  refresh();
  return { ok: true, message: "Transaksi keuangan dihapus." };
}

function parseCare(fd: FormData) {
  const errors: Record<string, string> = {};

  const residentId = text(fd, "residentId");
  if (!residentId) {
    errors.residentId = "Pilih penghuni.";
  }

  const type = text(fd, "type");
  if (!(CARE_TYPES as readonly string[]).includes(type)) {
    errors.type = "Pilih jenis layanan.";
  }

  const title = text(fd, "title");
  if (!title) {
    errors.title = "Judul layanan wajib diisi.";
  }

  const occurredAt = parseDateTime(text(fd, "occurredAt"));
  if (!occurredAt) {
    errors.occurredAt = "Tanggal dan waktu wajib diisi.";
  }

  const costRaw = text(fd, "cost");
  const cost = costRaw ? parsePositiveInt(costRaw) : null;
  if (costRaw && !cost) {
    errors.cost = "Biaya harus berupa angka lebih dari 0.";
  }

  if (Object.keys(errors).length > 0) {
    return { errors };
  }

  return {
    data: {
      residentId,
      type: type as CareType,
      title,
      notes: optional(fd, "notes"),
      vitals: optional(fd, "vitals"),
      medication: optional(fd, "medication"),
      visitorName: optional(fd, "visitorName"),
      cost,
      occurredAt: occurredAt as Date,
    },
  };
}

export async function createCareRecordAction(
  _prev: TransactionActionState,
  formData: FormData,
): Promise<TransactionActionState> {
  const auth = await requireStaffAccess();
  if ("error" in auth) return { message: auth.error };

  const { data, errors } = parseCare(formData);
  if (!data) return { errors, message: "Periksa kembali isian yang ditandai." };

  const resident = await prisma.resident.findUnique({
    where: { id: data.residentId },
    select: { id: true, fullName: true },
  });
  if (!resident) {
    return { errors: { residentId: "Penghuni tidak ditemukan." } };
  }

  await prisma.$transaction(async (tx) => {
    await tx.careRecord.create({
      data: {
        ...data,
        recordedById: auth.user.id,
      },
    });

    await tx.historyEntry.create({
      data: {
        action: "transaksi",
        summary: `${careTypeLabel[data.type]}: ${data.title}${careDetail(data)}`,
        residentName: resident.fullName,
        residentId: resident.id,
        actorId: auth.user.id,
      },
    });
  });

  refresh();
  return { ok: true, message: "Catatan layanan berhasil disimpan." };
}

export async function updateCareRecordAction(
  id: string,
  _prev: TransactionActionState,
  formData: FormData,
): Promise<TransactionActionState> {
  const auth = await requireStaffAccess();
  if ("error" in auth) return { message: auth.error };

  const existing = await prisma.careRecord.findUnique({ where: { id } });
  if (!existing) return { message: "Catatan layanan tidak ditemukan." };

  const { data, errors } = parseCare(formData);
  if (!data) return { errors, message: "Periksa kembali isian yang ditandai." };

  const resident = await prisma.resident.findUnique({
    where: { id: data.residentId },
    select: { id: true, fullName: true },
  });
  if (!resident) {
    return { errors: { residentId: "Penghuni tidak ditemukan." } };
  }

  await prisma.$transaction(async (tx) => {
    await tx.careRecord.update({
      where: { id },
      data,
    });

    await tx.historyEntry.create({
      data: {
        action: "transaksi",
        summary: `Perbarui ${careTypeLabel[data.type]}: ${data.title}${careDetail(data)}`,
        residentName: resident.fullName,
        residentId: resident.id,
        actorId: auth.user.id,
      },
    });
  });

  refresh();
  return { ok: true, message: "Catatan layanan diperbarui." };
}

export async function deleteCareRecordAction(
  id: string,
): Promise<TransactionActionState> {
  const auth = await requireFinancialAccess();
  if ("error" in auth) return { message: auth.error };

  const existing = await prisma.careRecord.findUnique({
    where: { id },
    include: { resident: { select: { fullName: true } } },
  });
  if (!existing) return { message: "Catatan layanan tidak ditemukan." };

  await prisma.$transaction(async (tx) => {
    await tx.careRecord.delete({ where: { id } });
    await tx.historyEntry.create({
      data: {
        action: "transaksi",
        summary: `Hapus ${careTypeLabel[existing.type]}: ${existing.title}${careDetail(existing)}`,
        residentName: existing.resident.fullName,
        residentId: existing.residentId,
        actorId: auth.user.id,
      },
    });
  });

  refresh();
  return { ok: true, message: "Catatan layanan dihapus." };
}
