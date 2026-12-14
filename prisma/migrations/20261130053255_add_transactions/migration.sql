-- CreateEnum
CREATE TYPE "TransactionType" AS ENUM ('pemasukan', 'pengeluaran');

-- CreateEnum
CREATE TYPE "TransactionCategory" AS ENUM ('iuran_penghuni', 'donasi', 'obat_kesehatan', 'kebutuhan_penghuni', 'operasional', 'lainnya');

-- CreateEnum
CREATE TYPE "PaymentMethod" AS ENUM ('tunai', 'transfer', 'qris');

-- CreateEnum
CREATE TYPE "PaymentStatus" AS ENUM ('lunas', 'pending');

-- CreateEnum
CREATE TYPE "CareType" AS ENUM ('pemeriksaan', 'pemberian_obat', 'kunjungan', 'izin_keluar');

-- AlterEnum
ALTER TYPE "HistoryAction" ADD VALUE 'transaksi';

-- CreateTable
CREATE TABLE "financial_transactions" (
    "id" TEXT NOT NULL,
    "type" "TransactionType" NOT NULL,
    "category" "TransactionCategory" NOT NULL,
    "amount" INTEGER NOT NULL,
    "description" TEXT NOT NULL,
    "counterparty" TEXT,
    "paymentMethod" "PaymentMethod" NOT NULL DEFAULT 'tunai',
    "status" "PaymentStatus" NOT NULL DEFAULT 'lunas',
    "transactionDate" DATE NOT NULL,
    "residentId" TEXT,
    "recordedById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "financial_transactions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "care_records" (
    "id" TEXT NOT NULL,
    "type" "CareType" NOT NULL,
    "title" TEXT NOT NULL,
    "notes" TEXT,
    "vitals" TEXT,
    "medication" TEXT,
    "visitorName" TEXT,
    "cost" INTEGER,
    "occurredAt" TIMESTAMP(3) NOT NULL,
    "residentId" TEXT NOT NULL,
    "recordedById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "care_records_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "financial_transactions_transactionDate_idx" ON "financial_transactions"("transactionDate");

-- CreateIndex
CREATE INDEX "financial_transactions_residentId_idx" ON "financial_transactions"("residentId");

-- CreateIndex
CREATE INDEX "care_records_occurredAt_idx" ON "care_records"("occurredAt");

-- CreateIndex
CREATE INDEX "care_records_residentId_idx" ON "care_records"("residentId");

-- AddForeignKey
ALTER TABLE "financial_transactions" ADD CONSTRAINT "financial_transactions_residentId_fkey" FOREIGN KEY ("residentId") REFERENCES "residents"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "financial_transactions" ADD CONSTRAINT "financial_transactions_recordedById_fkey" FOREIGN KEY ("recordedById") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "care_records" ADD CONSTRAINT "care_records_residentId_fkey" FOREIGN KEY ("residentId") REFERENCES "residents"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "care_records" ADD CONSTRAINT "care_records_recordedById_fkey" FOREIGN KEY ("recordedById") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
