"use client";

import { useState, useTransition } from "react";
import { assignRoomAction, saveRoomAction, type RoomInput } from "@/app/actions/kamar";
import {
  Field,
  FormError,
  Segmented,
  inputClass,
  selectClass,
  textareaClass,
} from "@/components/form-bits";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import type { Room, UnassignedResident } from "@/types/kamar";

type Result = { ok: true } | { ok: false; message: string };

function useDialogState(run: () => Promise<Result>) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    startTransition(async () => {
      const r = await run();
      if (r.ok) setOpen(false);
      else setError(r.message);
    });
  }
  return { open, setOpen, error, setError, pending, submit };
}

function Footer({ pending, label, onCancel }: { pending: boolean; label: string; onCancel: () => void }) {
  return (
    <DialogFooter>
      <Button type="button" variant="outline" className="h-11 rounded-xl px-5" disabled={pending} onClick={onCancel}>
        Batal
      </Button>
      <Button type="submit" disabled={pending} className="h-11 rounded-xl px-6">
        {pending ? "Menyimpan..." : label}
      </Button>
    </DialogFooter>
  );
}

// ---------- Tambah / ubah kamar ----------

export function RoomDialog({ room, trigger }: { room?: Room; trigger: React.ReactNode }) {
  const initial = (): RoomInput =>
    room
      ? { name: room.name, location: room.location ?? "", capacity: room.capacity, notes: room.notes ?? "" }
      : { name: "", location: "", capacity: 1, notes: "" };
  const [v, setV] = useState<RoomInput>(initial);
  const f = useDialogState(() => saveRoomAction(room?.id ?? null, v));
  const set = <K extends keyof RoomInput>(k: K, val: RoomInput[K]) => setV((p) => ({ ...p, [k]: val }));

  function onOpenChange(next: boolean) {
    if (f.pending) return;
    if (next) {
      setV(initial());
      f.setError(null);
    }
    f.setOpen(next);
  }

  return (
    <Dialog open={f.open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-h-[90dvh] overflow-y-auto rounded-3xl sm:max-w-md">
        <form onSubmit={f.submit} className="grid gap-5">
          <DialogHeader className="pr-8 text-left">
            <DialogTitle className="text-lg font-semibold tracking-tight">
              {room ? "Ubah kamar" : "Tambah kamar"}
            </DialogTitle>
            <DialogDescription>Satu kamar bisa untuk satu orang atau berdua.</DialogDescription>
          </DialogHeader>

          <Field label="Nama kamar" htmlFor="r-name" required>
            <Input
              id="r-name"
              required
              maxLength={40}
              value={v.name}
              onChange={(e) => set("name", e.target.value)}
              placeholder="Contoh: K-01"
              className={inputClass}
            />
          </Field>

          <Field label="Kapasitas" required>
            <Segmented
              value={v.capacity}
              onChange={(c) => set("capacity", c)}
              options={[
                { value: 1, label: "1 orang" },
                { value: 2, label: "2 orang" },
              ]}
            />
          </Field>

          <Field label="Lokasi" htmlFor="r-loc" hint="Opsional. Contoh: Lantai 1, dekat ruang makan.">
            <Input
              id="r-loc"
              value={v.location}
              onChange={(e) => set("location", e.target.value)}
              className={inputClass}
            />
          </Field>

          <Field label="Catatan" htmlFor="r-notes">
            <textarea
              id="r-notes"
              rows={3}
              value={v.notes}
              onChange={(e) => set("notes", e.target.value)}
              placeholder="Contoh: ada pegangan di kamar mandi"
              className={textareaClass}
            />
          </Field>

          <FormError message={f.error} />
          <Footer pending={f.pending} label="Simpan" onCancel={() => onOpenChange(false)} />
        </form>
      </DialogContent>
    </Dialog>
  );
}

// ---------- Tempatkan penghuni ke kamar tertentu ----------

export function AssignResidentDialog({
  room,
  candidates,
  trigger,
}: {
  room: Room;
  candidates: UnassignedResident[];
  trigger: React.ReactNode;
}) {
  const [residentId, setResidentId] = useState("");
  const f = useDialogState(() => assignRoomAction(residentId, room.id));

  function onOpenChange(next: boolean) {
    if (f.pending) return;
    if (next) {
      setResidentId("");
      f.setError(null);
    }
    f.setOpen(next);
  }

  return (
    <Dialog open={f.open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="rounded-3xl sm:max-w-md">
        <form onSubmit={f.submit} className="grid gap-5">
          <DialogHeader className="pr-8 text-left">
            <DialogTitle className="text-lg font-semibold tracking-tight">
              Tempatkan di kamar {room.name}
            </DialogTitle>
            <DialogDescription>
              Pilih penghuni yang belum punya kamar.
              {room.capacity === 2 && room.occupants.length === 1 && (
                <> Kamar ini sudah dihuni {room.occupants[0].fullName}.</>
              )}
            </DialogDescription>
          </DialogHeader>

          {candidates.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-border p-4 text-center text-sm text-muted-foreground">
              Semua penghuni aktif sudah punya kamar.
            </p>
          ) : (
            <Field label="Penghuni" htmlFor="a-res" required>
              <select
                id="a-res"
                required
                value={residentId}
                onChange={(e) => setResidentId(e.target.value)}
                className={selectClass}
              >
                <option value="">Pilih penghuni</option>
                {candidates.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.fullName} ({c.gender === "L" ? "L" : "P"})
                  </option>
                ))}
              </select>
            </Field>
          )}

          <FormError message={f.error} />
          <DialogFooter>
            <Button type="button" variant="outline" className="h-11 rounded-xl px-5" disabled={f.pending} onClick={() => onOpenChange(false)}>
              Batal
            </Button>
            <Button type="submit" disabled={f.pending || !residentId} className="h-11 rounded-xl px-6">
              {f.pending ? "Menyimpan..." : "Tempatkan"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

// ---------- Pindah kamar dari halaman penghuni ----------

export function ResidentRoomDialog({
  residentId,
  residentName,
  currentRoomId,
  rooms,
  trigger,
}: {
  residentId: string;
  residentName: string;
  currentRoomId: string | null;
  rooms: Room[];
  trigger: React.ReactNode;
}) {
  const [roomId, setRoomId] = useState(currentRoomId ?? "");
  const f = useDialogState(() => assignRoomAction(residentId, roomId || null));

  function onOpenChange(next: boolean) {
    if (f.pending) return;
    if (next) {
      setRoomId(currentRoomId ?? "");
      f.setError(null);
    }
    f.setOpen(next);
  }

  // Kamar yang masih punya tempat, ditambah kamar penghuni saat ini.
  const options = rooms.filter(
    (r) => r.id === currentRoomId || r.occupants.length < r.capacity,
  );

  return (
    <Dialog open={f.open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="rounded-3xl sm:max-w-md">
        <form onSubmit={f.submit} className="grid gap-5">
          <DialogHeader className="pr-8 text-left">
            <DialogTitle className="text-lg font-semibold tracking-tight">Atur kamar</DialogTitle>
            <DialogDescription>
              Pilih kamar untuk <span className="font-medium text-foreground">{residentName}</span>. Hanya kamar
              yang masih punya tempat yang tampil.
            </DialogDescription>
          </DialogHeader>

          <Field label="Kamar" htmlFor="rr-room">
            <select
              id="rr-room"
              value={roomId}
              onChange={(e) => setRoomId(e.target.value)}
              className={selectClass}
            >
              <option value="">Belum ada kamar</option>
              {options.map((r) => {
                const mates = r.occupants.filter((o) => o.id !== residentId);
                return (
                  <option key={r.id} value={r.id}>
                    {r.name}
                    {r.capacity === 2 ? " (berdua)" : " (sendiri)"}
                    {mates.length > 0 ? ` · bersama ${mates[0].fullName}` : ""}
                  </option>
                );
              })}
            </select>
          </Field>

          <FormError message={f.error} />
          <Footer pending={f.pending} label="Simpan" onCancel={() => onOpenChange(false)} />
        </form>
      </DialogContent>
    </Dialog>
  );
}
