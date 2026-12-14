import { prisma } from "@/lib/prisma";
import type { Room, UnassignedResident } from "@/types/kamar";

const iso = (d: Date) => d.toISOString().slice(0, 10);

const occupantSelect = {
  id: true,
  fullName: true,
  nickname: true,
  gender: true,
  birthDate: true,
  mobility: true,
} as const;

type RoomRow = {
  id: string;
  name: string;
  location: string | null;
  capacity: number;
  notes: string | null;
  residents: {
    id: string;
    fullName: string;
    nickname: string | null;
    gender: "L" | "P";
    birthDate: Date;
    mobility: "mandiri" | "tongkat" | "kursi_roda" | "bed_rest" | null;
  }[];
};

function toRoom(r: RoomRow): Room {
  return {
    id: r.id,
    name: r.name,
    location: r.location,
    capacity: r.capacity,
    notes: r.notes,
    occupants: r.residents.map((p) => ({ ...p, birthDate: iso(p.birthDate) })),
  };
}

// Hanya penghuni berstatus aktif yang dihitung menempati kamar.
const activeOnly = {
  where: { status: "aktif" as const },
  orderBy: { fullName: "asc" as const },
  select: occupantSelect,
};

export async function getRooms(): Promise<Room[]> {
  const rows = await prisma.kamar.findMany({
    orderBy: { name: "asc" },
    include: { residents: activeOnly },
  });
  return rows.map(toRoom);
}

export async function getUnassignedResidents(): Promise<UnassignedResident[]> {
  return prisma.resident.findMany({
    where: { status: "aktif", kamarId: null },
    orderBy: { fullName: "asc" },
    select: { id: true, fullName: true, gender: true },
  });
}

/** Kamar penghuni beserta teman sekamarnya, atau null jika belum punya kamar. */
export async function getRoomOfResident(residentId: string): Promise<Room | null> {
  const r = await prisma.resident.findUnique({
    where: { id: residentId },
    select: { status: true, kamar: { include: { residents: activeOnly } } },
  });
  if (!r || r.status !== "aktif" || !r.kamar) return null;
  return toRoom(r.kamar);
}
