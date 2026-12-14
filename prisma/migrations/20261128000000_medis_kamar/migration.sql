-- CreateEnum
CREATE TYPE "ConditionStatus" AS ENUM ('aktif', 'terkontrol', 'sembuh');

-- CreateEnum
CREATE TYPE "VisitKind" AS ENUM ('checkup', 'kontrol', 'vaksin', 'tindakan', 'lainnya');

-- CreateEnum
CREATE TYPE "ScheduleStatus" AS ENUM ('terjadwal', 'selesai', 'batal');

-- AlterTable
ALTER TABLE "residents" ADD COLUMN     "roomId" TEXT;

-- CreateTable
CREATE TABLE "rooms" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "location" TEXT,
    "capacity" INTEGER NOT NULL DEFAULT 1,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "rooms_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "medical_conditions" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "status" "ConditionStatus" NOT NULL DEFAULT 'aktif',
    "diagnosedAt" DATE,
    "medication" TEXT,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "residentId" TEXT NOT NULL,

    CONSTRAINT "medical_conditions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "medical_checkups" (
    "id" TEXT NOT NULL,
    "checkupDate" DATE NOT NULL,
    "facility" TEXT,
    "doctorName" TEXT,
    "systolic" INTEGER,
    "diastolic" INTEGER,
    "pulse" INTEGER,
    "weightKg" DOUBLE PRECISION,
    "bloodSugar" INTEGER,
    "cholesterol" INTEGER,
    "uricAcid" DOUBLE PRECISION,
    "conclusion" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "residentId" TEXT NOT NULL,

    CONSTRAINT "medical_checkups_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "medical_schedules" (
    "id" TEXT NOT NULL,
    "scheduledAt" TIMESTAMP(3) NOT NULL,
    "facility" TEXT NOT NULL,
    "kind" "VisitKind" NOT NULL DEFAULT 'checkup',
    "status" "ScheduleStatus" NOT NULL DEFAULT 'terjadwal',
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "medical_schedules_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "medical_schedule_residents" (
    "scheduleId" TEXT NOT NULL,
    "residentId" TEXT NOT NULL,

    CONSTRAINT "medical_schedule_residents_pkey" PRIMARY KEY ("scheduleId","residentId")
);

-- CreateIndex
CREATE UNIQUE INDEX "rooms_name_key" ON "rooms"("name");

-- CreateIndex
CREATE INDEX "medical_conditions_residentId_idx" ON "medical_conditions"("residentId");

-- CreateIndex
CREATE INDEX "medical_checkups_residentId_checkupDate_idx" ON "medical_checkups"("residentId", "checkupDate");

-- CreateIndex
CREATE INDEX "medical_schedules_scheduledAt_idx" ON "medical_schedules"("scheduledAt");

-- CreateIndex
CREATE INDEX "medical_schedule_residents_residentId_idx" ON "medical_schedule_residents"("residentId");

-- CreateIndex
CREATE INDEX "residents_roomId_idx" ON "residents"("roomId");

-- AddForeignKey
ALTER TABLE "residents" ADD CONSTRAINT "residents_roomId_fkey" FOREIGN KEY ("roomId") REFERENCES "rooms"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "medical_conditions" ADD CONSTRAINT "medical_conditions_residentId_fkey" FOREIGN KEY ("residentId") REFERENCES "residents"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "medical_checkups" ADD CONSTRAINT "medical_checkups_residentId_fkey" FOREIGN KEY ("residentId") REFERENCES "residents"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "medical_schedule_residents" ADD CONSTRAINT "medical_schedule_residents_scheduleId_fkey" FOREIGN KEY ("scheduleId") REFERENCES "medical_schedules"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "medical_schedule_residents" ADD CONSTRAINT "medical_schedule_residents_residentId_fkey" FOREIGN KEY ("residentId") REFERENCES "residents"("id") ON DELETE CASCADE ON UPDATE CASCADE;
