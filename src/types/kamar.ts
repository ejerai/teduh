import type { Gender, Mobility } from "@/types/resident";

export interface RoomOccupant {
  id: string;
  fullName: string;
  nickname: string | null;
  gender: Gender;
  birthDate: string; // YYYY-MM-DD
  mobility: Mobility | null;
}

export interface Room {
  id: string;
  name: string;
  location: string | null;
  capacity: number; // 1 = sendiri, 2 = berdua
  notes: string | null;
  occupants: RoomOccupant[];
}

export interface UnassignedResident {
  id: string;
  fullName: string;
  gender: Gender;
}
