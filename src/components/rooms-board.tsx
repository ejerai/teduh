"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { BedDouble, BedSingle, MapPin, Pencil, Plus, Search, UserMinus, UserPlus } from "lucide-react";
import { deleteRoomAction, assignRoomAction } from "@/app/actions/kamar";
import { ConfirmDeleteDialog } from "@/components/confirm-delete-dialog";
import { AssignResidentDialog, RoomDialog } from "@/components/room-dialogs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { getAge } from "@/lib/format";
import { mobilityLabel } from "@/lib/labels";
import { cn } from "@/lib/utils";
import type { Room, RoomOccupant, UnassignedResident } from "@/types/kamar";

type Filter = "semua" | "kosong" | "terisi" | "berdua";

const filters: { value: Filter; label: string }[] = [
  { value: "semua", label: "Semua" },
  { value: "kosong", label: "Ada tempat" },
  { value: "terisi", label: "Penuh" },
  { value: "berdua", label: "Berdua" },
];

function Occupant({ person, canEdit }: { person: RoomOccupant; canEdit: boolean }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function remove() {
    if (!window.confirm(`Keluarkan ${person.fullName} dari kamar ini?`)) return;
    setError(null);
    startTransition(async () => {
      const r = await assignRoomAction(person.id, null);
      if (!r.ok) setError(r.message);
    });
  }

  const initials = person.fullName
    .split(" ")
    .slice(0, 2)
    .map((w) => w[0])
    .join("");

  return (
    <div className="flex items-center gap-3 rounded-2xl bg-muted/60 p-2.5">
      <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
        {initials}
      </div>
      <div className="min-w-0 flex-1">
        <Link href={`/residents/${person.id}`} className="block truncate text-sm font-medium hover:text-primary">
          {person.fullName}
        </Link>
        <p className="truncate text-xs text-muted-foreground">
          {person.gender === "L" ? "Laki-laki" : "Perempuan"} · {getAge(person.birthDate)} th
          {person.mobility && person.mobility !== "mandiri" && ` · ${mobilityLabel[person.mobility]}`}
        </p>
        {error && <p className="text-xs text-destructive">{error}</p>}
      </div>
      {canEdit && (
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          disabled={pending}
          onClick={remove}
          aria-label={`Keluarkan ${person.fullName}`}
        >
          <UserMinus className="size-4" />
        </Button>
      )}
    </div>
  );
}

function RoomCard({
  room,
  candidates,
  canEdit,
}: {
  room: Room;
  candidates: UnassignedResident[];
  canEdit: boolean;
}) {
  const free = room.capacity - room.occupants.length;
  const Icon = room.capacity === 2 ? BedDouble : BedSingle;

  return (
    <div className="flex flex-col rounded-3xl border border-border bg-card p-5 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <Icon className="size-5" />
          </div>
          <div className="min-w-0">
            <h3 className="truncate text-base font-semibold tracking-tight">{room.name}</h3>
            <p className="text-xs text-muted-foreground">
              {room.capacity === 2 ? "Kamar berdua" : "Kamar sendiri"} · {room.occupants.length}/{room.capacity} terisi
            </p>
          </div>
        </div>

        {canEdit && (
          <div className="flex shrink-0 items-center">
            <RoomDialog
              room={room}
              trigger={
                <Button type="button" variant="ghost" size="icon-sm" aria-label={`Ubah kamar ${room.name}`}>
                  <Pencil className="size-4" />
                </Button>
              }
            />
            {room.occupants.length === 0 && (
              <ConfirmDeleteDialog
                title="Hapus kamar?"
                description={`Kamar ${room.name} akan dihapus dari daftar.`}
                onConfirm={() => deleteRoomAction(room.id)}
              />
            )}
          </div>
        )}
      </div>

      {room.location && (
        <p className="mt-3 flex items-start gap-1.5 text-sm text-muted-foreground">
          <MapPin className="mt-0.5 size-4 shrink-0" />
          {room.location}
        </p>
      )}

      <div className="mt-4 space-y-2">
        {room.occupants.map((o) => (
          <Occupant key={o.id} person={o} canEdit={canEdit} />
        ))}
        {Array.from({ length: Math.max(free, 0) }).map((_, i) => (
          <div
            key={i}
            className="flex items-center justify-between gap-3 rounded-2xl border border-dashed border-border p-2.5 pl-4"
          >
            <span className="text-sm text-muted-foreground">Tempat kosong</span>
            {canEdit && (
              <AssignResidentDialog
                room={room}
                candidates={candidates}
                trigger={
                  <Button type="button" variant="secondary" className="h-8 rounded-xl px-3">
                    <UserPlus className="size-4" />
                    Tempatkan
                  </Button>
                }
              />
            )}
          </div>
        ))}
      </div>

      {room.notes && <p className="mt-4 text-xs text-muted-foreground">{room.notes}</p>}
    </div>
  );
}

export function RoomsBoard({
  rooms,
  unassigned,
  canEdit,
}: {
  rooms: Room[];
  unassigned: UnassignedResident[];
  canEdit: boolean;
}) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("semua");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rooms.filter((r) => {
      const free = r.capacity - r.occupants.length;
      const matchFilter =
        filter === "semua" ||
        (filter === "kosong" && free > 0) ||
        (filter === "terisi" && free <= 0) ||
        (filter === "berdua" && r.capacity === 2);
      const matchQuery =
        q === "" ||
        r.name.toLowerCase().includes(q) ||
        (r.location ?? "").toLowerCase().includes(q) ||
        r.occupants.some((o) => o.fullName.toLowerCase().includes(q));
      return matchFilter && matchQuery;
    });
  }, [rooms, query, filter]);

  return (
    <div className="space-y-4">
      {unassigned.length > 0 && (
        <div className="rounded-3xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-500/20 dark:bg-amber-500/10 dark:text-amber-200">
          <p className="font-medium">{unassigned.length} penghuni aktif belum punya kamar</p>
          <p className="mt-1 text-xs opacity-80">
            {unassigned.slice(0, 6).map((u) => u.fullName).join(", ")}
            {unassigned.length > 6 && ` dan ${unassigned.length - 6} lainnya`}
          </p>
        </div>
      )}

      <div className="flex flex-col gap-3 @2xl:flex-row @2xl:items-center @2xl:justify-between">
        <div className="relative w-full @2xl:max-w-sm">
          <Search className="absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari kamar, lokasi, atau nama"
            className="h-11 rounded-2xl border-0 bg-muted pl-10 shadow-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex max-w-full overflow-x-auto rounded-2xl bg-muted p-1">
            {filters.map((f) => (
              <button
                key={f.value}
                onClick={() => setFilter(f.value)}
                className={cn(
                  "whitespace-nowrap rounded-xl px-3.5 py-1.5 text-sm font-medium transition-all",
                  filter === f.value ? "bg-card shadow-sm" : "text-foreground/60 hover:text-foreground",
                )}
              >
                {f.label}
              </button>
            ))}
          </div>
          {canEdit && (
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
      </div>

      <p className="text-sm text-muted-foreground">
        {filtered.length} dari {rooms.length} kamar
      </p>

      <div className="grid gap-4 @2xl:grid-cols-2 @4xl:grid-cols-3">
        {filtered.map((r) => (
          <RoomCard key={r.id} room={r} candidates={unassigned} canEdit={canEdit} />
        ))}
      </div>
      {filtered.length === 0 && (
        <p className="rounded-3xl bg-card py-10 text-center text-sm text-muted-foreground shadow-sm ring-1 ring-border">
          Tidak ada kamar yang cocok.
        </p>
      )}
    </div>
  );
}
