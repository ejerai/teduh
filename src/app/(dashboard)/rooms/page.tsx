import { BedDouble, DoorOpen, UserX, Users } from "lucide-react";
import { RoomsBoard } from "@/components/rooms-board";
import { RoomsMap } from "@/components/rooms-map";
import { StatCard } from "@/components/stat-card";
import { getResidents } from "@/lib/data";
import { getRooms, getUnassignedResidents } from "@/lib/room-data";
import { getSession } from "@/lib/session";

export default async function RoomsPage() {
  const [rooms, residents, unassigned, user] = await Promise.all([
    getRooms(),
    getResidents(),
    getUnassignedResidents(),
    getSession(),
  ]);
  const canEdit = !!user && user.role !== "pengasuh";

  const capacity = rooms.reduce((t, r) => t + r.capacity, 0);
  const occupied = rooms.reduce((t, r) => t + r.occupants.length, 0);
  const sharedRooms = rooms.filter((r) => r.capacity === 2).length;

  return (
    <div className="mx-auto w-full max-w-[1600px]">
      <h1 className="text-2xl font-semibold tracking-tight @lg:text-3xl">Kamar</h1>
      <p className="mt-1 text-sm text-muted-foreground @lg:text-base">
        Pembagian kamar penghuni. Satu kamar untuk satu orang, atau berdua jika diperlukan.
      </p>

      <div className="mt-6">
        <RoomsMap kamar={rooms} residents={residents} canManage={canEdit}>
          <div className="grid grid-cols-2 gap-3 @4xl:grid-cols-4 @4xl:gap-4">
            <StatCard label="Total kamar" value={rooms.length} hint={`${sharedRooms} kamar berdua`} icon={BedDouble} />
            <StatCard label="Terhuni" value={occupied} hint={`Dari ${capacity} tempat`} icon={Users} />
            <StatCard label="Tempat kosong" value={Math.max(capacity - occupied, 0)} hint="Bisa ditempati" icon={DoorOpen} />
            <StatCard label="Belum berkamar" value={unassigned.length} hint="Penghuni aktif" icon={UserX} />
          </div>
          <RoomsBoard rooms={rooms} unassigned={unassigned} canEdit={canEdit} />
        </RoomsMap>
      </div>
    </div>
  );
}