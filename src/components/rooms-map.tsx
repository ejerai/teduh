"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import {
  AlertCircle,
  BedDouble,
  Building2,
  DoorOpen,
  HeartPulse,
  Stethoscope,
  UserMinus,
  Pencil,
  Plus,
  UserPlus,
  Users,
} from "lucide-react";
import { assignRoomAction } from "@/app/actions/kamar";
import { RoomDialog } from "@/components/room-dialogs";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { mobilityLabel } from "@/lib/labels";
import { cn } from "@/lib/utils";
import type { Resident } from "@/types/resident";
import type { Room as Kamar } from "@/types/kamar";

type RoomType = "kamar_putra" | "kamar_putri" | "perawatan" | "kosong" | "fasilitas";

type Room = {
  id: string;
  code: string;
  name: string;
  zone: string;
  type: RoomType;
  capacity: number;
  notes: string | null;
  residents: Kamar["occupants"];
};

const roomTypeLabel: Record<RoomType, string> = {
  kamar_putra: "Kamar Putra",
  kamar_putri: "Kamar Putri",
  perawatan: "Ruang Perawatan",
  kosong: "Kamar Kosong",
  fasilitas: "Fasilitas Umum",
};

const zoneName: Record<RoomType, string> = {
  kamar_putra: "Sayap Timur (Putra)",
  kamar_putri: "Sayap Barat (Putri)",
  perawatan: "Zona Perawatan",
  kosong: "Belum ditentukan",
  fasilitas: "Fasilitas Pusat",
};

const fasilitas = (code: string, name: string, notes: string): Room => ({
  id: code,
  code,
  name,
  zone: zoneName.fasilitas,
  type: "fasilitas",
  capacity: 0,
  notes,
  residents: [],
});
const posRoom = fasilitas("POS", "Pos Perawat", "Stasiun jaga perawat, penyimpanan obat & rekam medis");
const aulaRoom = fasilitas("AULA", "Aula & Ruang Makan", "Area makan bersama, ibadah, dan kunjungan keluarga");

// zona dari lokasi, lalu jenis kelamin
function roomType(k: Kamar): RoomType {
  const lokasi = (k.location ?? "").toLowerCase();
  if (lokasi.includes("rawat")) return "perawatan";
  if (lokasi.includes("putra")) return "kamar_putra";
  if (lokasi.includes("putri")) return "kamar_putri";
  if (k.occupants.length === 0) return "kosong";
  return k.occupants[0].gender === "L" ? "kamar_putra" : "kamar_putri";
}

function toRoom(k: Kamar): Room {
  const type = roomType(k);
  return {
    id: k.id,
    code: k.name,
    name: k.location || (k.capacity === 2 ? "Kamar berdua" : "Kamar sendiri"),
    zone: zoneName[type],
    type,
    capacity: k.capacity,
    notes: k.notes,
    residents: k.occupants,
  };
}

function RoomTile({
  room,
  onSelect,
  className,
}: {
  room: Room;
  onSelect: (room: Room) => void;
  className?: string;
}) {
  const isFacility = room.type === "fasilitas";
  const count = room.residents.length;
  const isFull = !isFacility && count >= room.capacity;
  const hasHighCare = room.residents.some(
    (r) => r.mobility === "bed_rest" || r.mobility === "kursi_roda",
  );

  const statusTone = isFacility
    ? "border-dashed border-border bg-muted/60 hover:bg-muted"
    : isFull
      ? "border-primary/40 bg-primary/5 hover:border-primary"
      : count > 0
        ? "border-emerald-500/40 bg-emerald-500/5 hover:border-emerald-500"
        : "border-border bg-card hover:border-primary/50";

  return (
    <button
      type="button"
      onClick={() => onSelect(room)}
      className={cn(
        "group relative flex flex-col justify-between rounded-2xl border p-3.5 text-left transition-all hover:-translate-y-0.5 hover:shadow-md",
        statusTone,
        className,
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <span className="inline-block rounded-lg bg-background/80 px-2 py-0.5 text-[11px] font-semibold tracking-wide text-muted-foreground ring-1 ring-border">
            {room.code}
          </span>
          <p className="mt-1.5 truncate text-sm font-semibold">{room.name}</p>
        </div>

        {isFacility ? (
          <div className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-background/80 text-muted-foreground ring-1 ring-border">
            {room.code === "POS" ? (
              <Stethoscope className="size-4" />
            ) : (
              <Building2 className="size-4" />
            )}
          </div>
        ) : (
          <Badge
            variant={isFull ? "default" : "secondary"}
            className="shrink-0 rounded-lg text-[11px] tabular-nums"
          >
            {count}/{room.capacity}
          </Badge>
        )}
      </div>

      {isFacility ? (
        <p className="mt-3 line-clamp-2 text-xs text-muted-foreground">
          {room.notes}
        </p>
      ) : (
        <div className="mt-3 space-y-2">
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
            <div
              className={cn(
                "h-full rounded-full transition-all",
                isFull ? "bg-primary" : "bg-emerald-500",
              )}
              style={{
                width: `${Math.min(100, (count / Math.max(1, room.capacity)) * 100)}%`,
              }}
            />
          </div>

          {count === 0 ? (
            <p className="text-xs text-muted-foreground">Kosong — siap ditempati</p>
          ) : (
            <div className="flex flex-wrap gap-1">
              {room.residents.map((r) => (
                <span
                  key={r.id}
                  className="inline-flex max-w-full items-center gap-1 truncate rounded-lg bg-background/90 px-2 py-0.5 text-[11px] font-medium ring-1 ring-border"
                >
                  {r.nickname || r.fullName.split(" ")[0]}
                </span>
              ))}
            </div>
          )}

          {hasHighCare && (
            <p className="inline-flex items-center gap-1 text-[11px] font-medium text-amber-600 dark:text-amber-400">
              <HeartPulse className="size-3" />
              Butuh perhatian mobilitas
            </p>
          )}
        </div>
      )}
    </button>
  );
}

export function RoomsMap({
  kamar,
  residents,
  canManage,
  children,
}: {
  kamar: Kamar[];
  residents: Resident[];
  canManage: boolean;
  children: React.ReactNode;
}) {
  const [view, setView] = useState<"daftar" | "denah">("daftar");
  const [selectedRoomId, setSelectedRoomId] = useState<string | null>(null);
  const [assignResidentId, setAssignResidentId] = useState("");
  const [feedback, setFeedback] = useState<{ ok: boolean; message: string } | null>(
    null,
  );
  const [pending, startTransition] = useTransition();

  const rooms = useMemo(() => kamar.map(toRoom), [kamar]);

  const selectedRoom = useMemo(
    () => [...rooms, posRoom, aulaRoom].find((r) => r.id === selectedRoomId) ?? null,
    [rooms, selectedRoomId],
  );

  const activeResidents = useMemo(
    () => residents.filter((r) => r.status === "aktif"),
    [residents],
  );

  const residentRoomMap = useMemo(() => {
    const map = new Map<string, Room>();
    for (const room of rooms) {
      for (const res of room.residents) {
        map.set(res.id, room);
      }
    }
    return map;
  }, [rooms]);

  const unassignedResidents = useMemo(
    () => activeResidents.filter((r) => !residentRoomMap.has(r.id)),
    [activeResidents, residentRoomMap],
  );

  const stats = useMemo(() => {
    const livingRooms = rooms.filter((r) => r.type !== "fasilitas");
    const totalBeds = livingRooms.reduce((acc, r) => acc + r.capacity, 0);
    const occupiedBeds = livingRooms.reduce((acc, r) => acc + r.residents.length, 0);
    const availableRooms = livingRooms.filter(
      (r) => r.residents.length < r.capacity,
    ).length;

    return [
      {
        label: "Kamar hunian",
        value: livingRooms.length,
        hint: `${availableRooms} kamar masih ada slot`,
        icon: DoorOpen,
      },
      {
        label: "Kapasitas kasur",
        value: `${occupiedBeds}/${totalBeds}`,
        hint: `${Math.max(0, totalBeds - occupiedBeds)} kasur tersedia`,
        icon: BedDouble,
      },
      {
        label: "Penghuni aktif",
        value: activeResidents.length,
        hint: `${residentRoomMap.size} sudah dapat kamar`,
        icon: Users,
      },
      {
        label: "Belum dapat kamar",
        value: unassignedResidents.length,
        hint: "Perlu penempatan",
        icon: UserPlus,
      },
    ];
  }, [rooms, activeResidents.length, residentRoomMap.size, unassignedResidents.length]);

  const putraRooms = rooms.filter((r) => r.type === "kamar_putra");
  const putriRooms = rooms.filter((r) => r.type === "kamar_putri");
  const careRooms = rooms.filter((r) => r.type === "perawatan");
  const emptyRooms = rooms.filter((r) => r.type === "kosong");
  const selectedKamar = kamar.find((k) => k.id === selectedRoomId);

  const assignableResidents = useMemo(() => {
    if (!selectedRoom) return [];
    const currentIds = new Set(selectedRoom.residents.map((r) => r.id));
    return activeResidents.filter((r) => !currentIds.has(r.id));
  }, [activeResidents, selectedRoom]);

  function openRoom(room: Room) {
    setSelectedRoomId(room.id);
    setAssignResidentId("");
    setFeedback(null);
  }

  function simpan(residentId: string, roomId: string | null, pesan: string) {
    setFeedback(null);
    startTransition(async () => {
      const res = await assignRoomAction(residentId, roomId);
      setFeedback(res.ok ? { ok: true, message: pesan } : res);
      if (res.ok) setAssignResidentId("");
    });
  }

  function handleAssign() {
    if (!selectedRoom || !assignResidentId) return;
    simpan(assignResidentId, selectedRoom.id, `Penghuni ditempatkan di ${selectedRoom.code}.`);
  }

  function handleRemove(residentId: string) {
    simpan(residentId, null, "Penghuni dikeluarkan dari kamar.");
  }

  const toggle = (
    <div className="inline-flex rounded-2xl bg-muted p-1">
      {(["daftar", "denah"] as const).map((v) => (
        <button
          key={v}
          type="button"
          onClick={() => setView(v)}
          className={cn(
            "rounded-xl px-5 py-1.5 text-sm font-medium capitalize transition-all",
            view === v ? "bg-card shadow-sm" : "text-foreground/60 hover:text-foreground",
          )}
        >
          {v}
        </button>
      ))}
    </div>
  );

  if (view === "daftar") {
    return (
      <div className="space-y-4">
        {toggle}
        {children}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        {toggle}
        {canManage && (
          <RoomDialog
            trigger={
              <Button type="button" className="h-10 rounded-full px-5">
                <Plus className="size-4" />
                Tambah kamar
              </Button>
            }
          />
        )}
      </div>

      <div className="grid grid-cols-2 gap-3 @4xl:grid-cols-4 @4xl:gap-4">
        {stats.map(({ label, value, hint, icon: Icon }) => (
          <div
            key={label}
            className="relative min-w-0 rounded-3xl border border-border bg-card p-4 shadow-sm sm:p-5"
          >
            <div className="absolute right-3 top-3 flex size-9 items-center justify-center rounded-2xl bg-primary/10 text-primary sm:right-4 sm:top-4">
              <Icon className="size-[18px]" />
            </div>
            <p className="truncate pr-11 text-[13px] font-medium text-muted-foreground">
              {label}
            </p>
            <p className="mt-2 text-2xl font-semibold tabular-nums tracking-tight sm:text-3xl">
              {value}
            </p>
            <p className="mt-1 truncate text-xs text-muted-foreground">{hint}</p>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
        <span className="inline-flex items-center gap-1.5">
          <span className="size-2.5 rounded-full bg-emerald-500" />
          Masih ada slot kosong
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="size-2.5 rounded-full bg-primary" />
          Kamar penuh
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="size-2.5 rounded-full border border-border bg-card" />
          Kosong
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="size-2.5 rounded-full border border-dashed border-border bg-muted" />
          Fasilitas umum
        </span>
      </div>

      {/* Denah Bangunan 2D */}
      <div className="rounded-3xl border border-border bg-card/60 p-4 shadow-sm sm:p-6">
        <div className="grid gap-4 lg:grid-cols-12">
          <div className="space-y-2 lg:col-span-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Sayap Timur · Blok Putra
            </p>
            <div className="grid grid-cols-2 gap-3 xl:grid-cols-3">
              {putraRooms.map((room) => (
                <RoomTile key={room.id} room={room} onSelect={openRoom} />
              ))}
            </div>
          </div>

          <div className="space-y-2 lg:col-span-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Pusat
            </p>
            <RoomTile room={posRoom} onSelect={openRoom} className="w-full lg:h-[calc(100%-1.5rem)]" />
          </div>

          <div className="space-y-2 lg:col-span-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Sayap Barat · Blok Putri
            </p>
            <div className="grid grid-cols-2 gap-3 xl:grid-cols-3">
              {putriRooms.map((room) => (
                <RoomTile key={room.id} room={room} onSelect={openRoom} />
              ))}
            </div>
          </div>
        </div>

        <div className="my-4 flex items-center justify-center rounded-2xl border border-dashed border-border bg-muted/40 px-4 py-2.5 text-xs font-medium tracking-wide text-muted-foreground">
          Koridor Utama — Jalur Akses Kursi Roda & Pegangan Dinding
        </div>

        <div className="grid gap-4 lg:grid-cols-12">
          <div className="space-y-2 lg:col-span-6">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Zona Perawatan & Pemulihan
            </p>
            <div className="grid gap-3 sm:grid-cols-2">
              {careRooms.map((room) => (
                <RoomTile key={room.id} room={room} onSelect={openRoom} />
              ))}
            </div>
            {careRooms.length === 0 && (
              <p className="text-xs text-muted-foreground">
                Isi lokasi kamar dengan “Perawatan” agar tampil di sini.
              </p>
            )}
          </div>

          <div className="space-y-2 lg:col-span-6">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Area Bersama
            </p>
            <RoomTile room={aulaRoom} onSelect={openRoom} className="w-full lg:h-[calc(100%-1.5rem)]" />
          </div>
        </div>
      </div>

      {emptyRooms.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Kamar Kosong
          </p>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4 xl:grid-cols-6">
            {emptyRooms.map((room) => (
              <RoomTile key={room.id} room={room} onSelect={openRoom} />
            ))}
          </div>
        </div>
      )}

      {/* Daftar penghuni yang belum mendapat kamar */}
      <div className="rounded-3xl border border-border bg-card p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold">
              Penghuni Aktif Belum Dapat Kamar ({unassignedResidents.length})
            </h2>
            <p className="text-xs text-muted-foreground">
              Klik salah satu kamar pada denah di atas untuk menempatkan penghuni.
            </p>
          </div>
        </div>

        {unassignedResidents.length === 0 ? (
          <p className="mt-4 text-sm text-muted-foreground">
            Semua penghuni aktif sudah menempati kamar.
          </p>
        ) : (
          <div className="mt-4 flex flex-wrap gap-2">
            {unassignedResidents.map((r) => (
              <Link
                key={r.id}
                href={`/residents/${r.id}`}
                className="inline-flex items-center gap-2 rounded-xl border border-border bg-muted/50 px-3 py-1.5 text-sm transition-colors hover:bg-muted"
              >
                <span className="font-medium">{r.fullName}</span>
                {r.mobility && r.mobility !== "mandiri" && (
                  <Badge variant="outline" className="rounded-md text-[11px]">
                    {mobilityLabel[r.mobility]}
                  </Badge>
                )}
              </Link>
            ))}
          </div>
        )}
      </div>

      <Dialog
        open={Boolean(selectedRoom)}
        onOpenChange={(open) => !pending && !open && setSelectedRoomId(null)}
      >
        {selectedRoom && (
          <DialogContent className="rounded-3xl sm:max-w-lg">
            <DialogHeader className="pr-8 text-left">
              <div className="flex items-center gap-2">
                <Badge variant="secondary" className="rounded-lg">
                  {selectedRoom.code}
                </Badge>
                <span className="text-xs text-muted-foreground">
                  {roomTypeLabel[selectedRoom.type]} · {selectedRoom.zone}
                </span>
              </div>
              <DialogTitle className="pt-1 text-lg font-semibold tracking-tight">
                {selectedRoom.name}
              </DialogTitle>
              <DialogDescription>
                {selectedRoom.notes || "Informasi penempatan kamar penghuni."}
              </DialogDescription>
              {canManage && selectedKamar && (
                <RoomDialog
                  room={selectedKamar}
                  trigger={
                    <Button type="button" variant="outline" size="sm" className="w-fit rounded-xl">
                      <Pencil className="size-3.5" />
                      Ubah kamar
                    </Button>
                  }
                />
              )}
            </DialogHeader>

            {feedback && (
              <div
                className={cn(
                  "flex items-start gap-2 rounded-2xl px-3.5 py-2.5 text-sm",
                  feedback.ok
                    ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                    : "bg-destructive/10 text-destructive",
                )}
              >
                <AlertCircle className="mt-0.5 size-4 shrink-0" />
                <span>{feedback.message}</span>
              </div>
            )}

            {selectedRoom.type === "fasilitas" ? (
              <p className="rounded-2xl bg-muted/60 p-4 text-sm text-muted-foreground">
                Ruangan ini merupakan fasilitas bersama dan tidak digunakan sebagai kamar tidur penghuni.
              </p>
            ) : (
              <div className="space-y-5">
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium">Penghuni di kamar ini</span>
                    <span className="tabular-nums text-muted-foreground">
                      {selectedRoom.residents.length}/{selectedRoom.capacity} terisi
                    </span>
                  </div>

                  {selectedRoom.residents.length === 0 ? (
                    <p className="rounded-2xl border border-dashed border-border p-4 text-center text-sm text-muted-foreground">
                      Belum ada penghuni di kamar ini.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {selectedRoom.residents.map((r) => (
                        <div
                          key={r.id}
                          className="flex items-center justify-between gap-3 rounded-2xl border border-border bg-muted/30 px-3.5 py-2.5"
                        >
                          <div className="min-w-0">
                            <Link
                              href={`/residents/${r.id}`}
                              className="block truncate text-sm font-medium text-primary hover:underline"
                            >
                              {r.fullName}
                            </Link>
                            <p className="text-xs text-muted-foreground">
                              {r.gender === "L" ? "Laki-laki" : "Perempuan"}
                              {r.mobility ? ` · ${mobilityLabel[r.mobility]}` : ""}
                            </p>
                          </div>

                          {canManage && (
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              disabled={pending}
                              onClick={() => handleRemove(r.id)}
                              className="h-8 rounded-xl text-xs text-destructive hover:text-destructive"
                            >
                              <UserMinus className="size-3.5" />
                              Keluarkan
                            </Button>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {canManage && (
                  <div className="space-y-2 border-t border-border pt-4">
                    <p className="text-sm font-medium">
                      Tempatkan / pindahkan penghuni ke kamar ini
                    </p>
                    {selectedRoom.residents.length >= selectedRoom.capacity ? (
                      <p className="text-xs text-muted-foreground">
                        Kamar sudah penuh. Keluarkan salah satu penghuni terlebih dahulu untuk mengganti.
                      </p>
                    ) : (
                      <div className="flex flex-col gap-2 sm:flex-row">
                        <select
                          value={assignResidentId}
                          onChange={(e) => setAssignResidentId(e.target.value)}
                          className="flex h-10 flex-1 rounded-xl border border-input bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                          <option value="">Pilih penghuni aktif...</option>
                          {assignableResidents.map((r) => {
                            const currentRoom = residentRoomMap.get(r.id);
                            return (
                              <option key={r.id} value={r.id}>
                                {r.fullName}
                                {currentRoom ? ` (saat ini: ${currentRoom.code})` : ""}
                              </option>
                            );
                          })}
                        </select>
                        <Button
                          type="button"
                          disabled={!assignResidentId || pending}
                          onClick={handleAssign}
                          className="h-10 rounded-xl px-4"
                        >
                          {pending ? "Menyimpan..." : "Tempatkan"}
                        </Button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </DialogContent>
        )}
      </Dialog>
    </div>
  );
}
