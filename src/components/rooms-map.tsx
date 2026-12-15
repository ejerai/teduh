"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { Stethoscope, UserMinus, UserPlus } from "lucide-react";
import { assignRoomAction } from "@/app/actions/kamar";
import { AssignResidentDialog } from "@/components/room-dialogs";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import type { Room, UnassignedResident } from "@/types/kamar";

function Tile({ room, onClick }: { room: Room; onClick: () => void }) {
  const terisi = room.occupants.length;
  const penuh = terisi >= room.capacity;

  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "flex min-h-24 min-w-0 flex-col rounded-2xl border p-3 text-left transition-all hover:-translate-y-0.5 hover:shadow-md",
        terisi === 0 && "border-dashed border-border bg-card",
        terisi > 0 && penuh && "border-primary/40 bg-primary/10",
        terisi > 0 && !penuh && "border-emerald-500/40 bg-emerald-500/10",
      )}
    >
      <span className="flex w-full items-center justify-between gap-2">
        <span className="truncate text-sm font-semibold">{room.name}</span>
        <span className="text-xs tabular-nums text-muted-foreground">
          {terisi}/{room.capacity}
        </span>
      </span>
      <span className="mt-2 flex w-full flex-col gap-0.5">
        {room.occupants.map((o) => (
          <span key={o.id} className="truncate text-xs">
            {o.nickname || o.fullName}
          </span>
        ))}
        {terisi === 0 && <span className="text-xs text-muted-foreground">Kosong</span>}
      </span>
    </button>
  );
}

function Wing({ title, rooms, onPick }: { title: string; rooms: Room[]; onPick: (id: string) => void }) {
  return (
    <section className="min-w-0">
      <h2 className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">{title}</h2>
      {rooms.length === 0 ? (
        <p className="text-xs text-muted-foreground">Belum ada kamar.</p>
      ) : (
        <div className="grid grid-cols-2 gap-2 @4xl:grid-cols-3">
          {rooms.map((r) => (
            <Tile key={r.id} room={r} onClick={() => onPick(r.id)} />
          ))}
        </div>
      )}
    </section>
  );
}

export function RoomsMap({
  rooms,
  unassigned,
  canEdit,
  children,
}: {
  rooms: Room[];
  unassigned: UnassignedResident[];
  canEdit: boolean;
  children: React.ReactNode;
}) {
  const [view, setView] = useState<"daftar" | "denah">("daftar");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const selected = rooms.find((r) => r.id === selectedId);

  // kelompok menurut penghuni
  const semua = (r: Room, g: "L" | "P") => r.occupants.length > 0 && r.occupants.every((o) => o.gender === g);
  const putra = rooms.filter((r) => semua(r, "L"));
  const putri = rooms.filter((r) => semua(r, "P"));
  const campuran = rooms.filter((r) => r.occupants.length > 0 && !putra.includes(r) && !putri.includes(r));
  const kosong = rooms.filter((r) => r.occupants.length === 0);

  function pick(id: string) {
    setError(null);
    setSelectedId(id);
  }

  function remove(residentId: string, name: string) {
    if (!window.confirm(`Keluarkan ${name} dari kamar ini?`)) return;
    setError(null);
    startTransition(async () => {
      const r = await assignRoomAction(residentId, null);
      if (!r.ok) setError(r.message);
    });
  }

  return (
    <div className="space-y-4">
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

      {view === "daftar" ? (
        children
      ) : (
        <div className="space-y-4 rounded-3xl border border-border bg-card p-4 shadow-sm @lg:p-6">
          <div className="grid gap-4 @4xl:grid-cols-[1fr_11rem_1fr]">
            <Wing title="Sayap putra" rooms={putra} onPick={pick} />
            <div className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-border bg-muted/50 p-4 text-center">
              <Stethoscope className="size-5 text-muted-foreground" />
              <p className="text-sm font-medium">Pos perawat</p>
            </div>
            <Wing title="Sayap putri" rooms={putri} onPick={pick} />
          </div>

          <div className="rounded-2xl bg-muted py-2 text-center text-xs text-muted-foreground">Koridor utama</div>

          {campuran.length > 0 && <Wing title="Kamar campuran" rooms={campuran} onPick={pick} />}
          {kosong.length > 0 && <Wing title="Kamar kosong" rooms={kosong} onPick={pick} />}
        </div>
      )}

      <Dialog open={!!selected} onOpenChange={(open) => !open && setSelectedId(null)}>
        <DialogContent>
          {selected && (
            <>
              <DialogHeader>
                <DialogTitle>Kamar {selected.name}</DialogTitle>
                <DialogDescription>
                  {selected.occupants.length}/{selected.capacity} terisi
                  {selected.location && ` · ${selected.location}`}
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-2">
                {selected.occupants.map((o) => (
                  <div key={o.id} className="flex items-center justify-between gap-3 rounded-2xl bg-muted/60 p-3">
                    <Link href={`/residents/${o.id}`} className="truncate text-sm font-medium hover:text-primary">
                      {o.fullName}
                    </Link>
                    {canEdit && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        disabled={pending}
                        onClick={() => remove(o.id, o.fullName)}
                        aria-label={`Keluarkan ${o.fullName}`}
                      >
                        <UserMinus className="size-4" />
                      </Button>
                    )}
                  </div>
                ))}

                {canEdit && selected.occupants.length < selected.capacity && (
                  <AssignResidentDialog
                    room={selected}
                    candidates={unassigned}
                    trigger={
                      <Button type="button" variant="secondary" className="h-10 w-full rounded-xl">
                        <UserPlus className="size-4" />
                        Tempatkan
                      </Button>
                    }
                  />
                )}
                {error && <p className="text-sm text-destructive">{error}</p>}
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}