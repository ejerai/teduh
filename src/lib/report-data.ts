import { prisma } from "@/lib/prisma";
import { getMedicalSummary, getSchedules } from "@/lib/medical-data";
import { getRooms } from "@/lib/room-data";
import type { MedicalSchedule } from "@/types/medical";
import type { Room } from "@/types/kamar";

export interface ReportChange {
  id: string;
  summary: string;
  residentName: string;
  actor: string;
  timestamp: string;
}

export interface MedicalRoomReport {
  rooms: Room[];
  capacity: number;
  occupied: number;
  upcoming: MedicalSchedule[];
  doneCount: number;
  cancelledCount: number;
  summary: Awaited<ReturnType<typeof getMedicalSummary>>;
  changes: ReportChange[];
}

/** Bahan bagian "Kamar dan medis" di halaman Laporan. */
export async function getMedicalRoomReport(): Promise<MedicalRoomReport> {
  const [rooms, schedules, summary, history] = await Promise.all([
    getRooms(),
    getSchedules(),
    getMedicalSummary(),
    prisma.historyEntry.findMany({
      where: {
        OR: [
          { summary: { startsWith: "Medis:" } },
          { summary: { startsWith: "Kamar:" } },
          { summary: { startsWith: "Jadwal:" } },
        ],
      },
      orderBy: { createdAt: "desc" },
      take: 12,
      include: { actor: { select: { name: true } } },
    }),
  ]);

  return {
    rooms,
    capacity: rooms.reduce((t, r) => t + r.capacity, 0),
    occupied: rooms.reduce((t, r) => t + r.occupants.length, 0),
    upcoming: schedules.filter((s) => s.upcoming).slice(0, 4),
    doneCount: schedules.filter((s) => s.status === "selesai").length,
    cancelledCount: schedules.filter((s) => s.status === "batal").length,
    summary,
    changes: history.map((h) => ({
      id: h.id,
      summary: h.summary,
      residentName: h.residentName,
      actor: h.actor.name,
      timestamp: h.createdAt.toISOString(),
    })),
  };
}
