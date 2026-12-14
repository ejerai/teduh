import type { Gender, Mobility } from "@/types/resident";
import type {
  CareType,
  PaymentMethod,
  PaymentStatus,
  TransactionCategory,
  TransactionType,
} from "@/types/transaction";
import type { RoomType } from "@/types/room";

export const genderLabel: Record<Gender, string> = {
  L: "Laki-laki",
  P: "Perempuan",
};

export const mobilityLabel: Record<Mobility, string> = {
  mandiri: "Mandiri",
  tongkat: "Tongkat",
  kursi_roda: "Kursi roda",
  bed_rest: "Bed rest",
};

export const transactionTypeLabel: Record<TransactionType, string> = {
  pemasukan: "Pemasukan",
  pengeluaran: "Pengeluaran",
};

export const transactionCategoryLabel: Record<TransactionCategory, string> = {
  iuran_penghuni: "Iuran penghuni",
  donasi: "Donasi",
  obat_kesehatan: "Obat & kesehatan",
  kebutuhan_penghuni: "Kebutuhan penghuni",
  operasional: "Operasional panti",
  lainnya: "Lainnya",
};

export const paymentMethodLabel: Record<PaymentMethod, string> = {
  tunai: "Tunai",
  transfer: "Transfer bank",
  qris: "QRIS",
};

export const paymentStatusLabel: Record<PaymentStatus, string> = {
  lunas: "Lunas",
  pending: "Menunggu",
};

export const careTypeLabel: Record<CareType, string> = {
  pemeriksaan: "Pemeriksaan kesehatan",
  pemberian_obat: "Pemberian obat",
  kunjungan: "Kunjungan keluarga",
  izin_keluar: "Izin keluar",
};

export const roomTypeLabel: Record<RoomType, string> = {
  kamar_putra: "Kamar Putra",
  kamar_putri: "Kamar Putri",
  perawatan: "Ruang Perawatan",
  fasilitas: "Fasilitas Umum",
};

export const CLOTHING_SIZES = ["S", "M", "L", "XL", "XXL"] as const;
export const MOBILITIES = ["mandiri", "tongkat", "kursi_roda", "bed_rest"] as const;
export const TRANSACTION_TYPES = ["pemasukan", "pengeluaran"] as const;
export const TRANSACTION_CATEGORIES = [
  "iuran_penghuni",
  "donasi",
  "obat_kesehatan",
  "kebutuhan_penghuni",
  "operasional",
  "lainnya",
] as const;
export const PAYMENT_METHODS = ["tunai", "transfer", "qris"] as const;
export const PAYMENT_STATUSES = ["lunas", "pending"] as const;
export const CARE_TYPES = [
  "pemeriksaan",
  "pemberian_obat",
  "kunjungan",
  "izin_keluar",
] as const;
