export type TransactionType = "pemasukan" | "pengeluaran";

export type TransactionCategory =
  | "iuran_penghuni"
  | "donasi"
  | "obat_kesehatan"
  | "kebutuhan_penghuni"
  | "operasional"
  | "lainnya";

export type PaymentMethod = "tunai" | "transfer" | "qris";
export type PaymentStatus = "lunas" | "pending";

export type CareType =
  | "pemeriksaan"
  | "pemberian_obat"
  | "kunjungan"
  | "izin_keluar";

export interface FinancialTransaction {
  id: string;
  type: TransactionType;
  category: TransactionCategory;
  amount: number;
  description: string;
  counterparty: string | null;
  paymentMethod: PaymentMethod;
  status: PaymentStatus;
  transactionDate: string; // YYYY-MM-DD
  residentId: string | null;
  residentName: string | null;
  recordedBy: string;
  createdAt: string; // ISO 8601
}

export interface CareRecord {
  id: string;
  type: CareType;
  title: string;
  notes: string | null;
  vitals: string | null;
  medication: string | null;
  visitorName: string | null;
  cost: number | null;
  occurredAt: string; // ISO 8601
  residentId: string;
  residentName: string;
  recordedBy: string;
  createdAt: string; // ISO 8601
}
