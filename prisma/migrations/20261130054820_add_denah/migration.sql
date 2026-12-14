-- ganti nama kolom Kamar, isi tetap
ALTER TABLE "residents" RENAME COLUMN "roomId" TO "kamarId";
ALTER INDEX "residents_roomId_idx" RENAME TO "residents_kamarId_idx";
ALTER TABLE "residents" RENAME CONSTRAINT "residents_roomId_fkey" TO "residents_kamarId_fkey";

CREATE TYPE "RoomType" AS ENUM ('kamar_putra', 'kamar_putri', 'perawatan', 'fasilitas');

ALTER TABLE "residents" ADD COLUMN "roomId" TEXT;

CREATE TABLE "denah_rooms" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "zone" TEXT NOT NULL,
    "type" "RoomType" NOT NULL,
    "capacity" INTEGER NOT NULL DEFAULT 0,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "denah_rooms_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "denah_rooms_code_key" ON "denah_rooms"("code");

CREATE INDEX "residents_roomId_idx" ON "residents"("roomId");

ALTER TABLE "residents" ADD CONSTRAINT "residents_roomId_fkey" FOREIGN KEY ("roomId") REFERENCES "denah_rooms"("id") ON DELETE SET NULL ON UPDATE CASCADE;