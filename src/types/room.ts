import type { Gender, Mobility, ResidentStatus } from "@/types/resident";

export type RoomType = "kamar_putra" | "kamar_putri" | "perawatan" | "fasilitas";

export interface RoomResident {
  id: string;
  fullName: string;
  nickname: string | null;
  gender: Gender;
  mobility: Mobility | null;
  status: ResidentStatus;
}

export interface Room {
  id: string;
  code: string;
  name: string;
  zone: string;
  type: RoomType;
  capacity: number;
  notes: string | null;
  residents: RoomResident[];
}
