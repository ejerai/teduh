"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { authorizeEditor, type ActionResult } from "@/lib/authorize";

function refresh() {
  revalidatePath("/", "layout");
}

async function logRoom(summary: string, actorId: string) {
  await prisma.historyEntry.create({
    data: { action: "ubah", summary, residentName: "Kamar", actorId },
  });
}

export type RoomInput = {
  name: string;
  location: string;
  capacity: number;
  notes: string;
};

export async function saveRoomAction(
  roomId: string | null,
  input: RoomInput,
): Promise<ActionResult> {
  const auth = await authorizeEditor();
  if (!auth.ok) return { ok: false, message: auth.error };

  const name = input.name.trim();
  if (!name) return { ok: false, message: "Nama kamar wajib diisi." };
  if (name.length > 40) return { ok: false, message: "Nama kamar terlalu panjang (maksimal 40 karakter)." };
  if (input.capacity !== 1 && input.capacity !== 2)
    return { ok: false, message: "Kapasitas kamar hanya 1 atau 2 orang." };

  const duplicate = await prisma.kamar.findUnique({ where: { name } });
  if (duplicate && duplicate.id !== roomId)
    return { ok: false, message: `Nama kamar "${name}" sudah dipakai.` };

  const data = {
    name,
    location: input.location.trim() || null,
    capacity: input.capacity,
    notes: input.notes.trim() || null,
  };

  if (roomId) {
    const occupants = await prisma.resident.count({
      where: { kamarId: roomId, status: "aktif" },
    });
    if (input.capacity < occupants)
      return {
        ok: false,
        message: `Kamar ini dihuni ${occupants} orang. Pindahkan salah satunya dulu sebelum mengubah menjadi kamar sendiri.`,
      };
    const exists = await prisma.kamar.findUnique({ where: { id: roomId } });
    if (!exists) return { ok: false, message: "Kamar tidak ditemukan." };
    await prisma.kamar.update({ where: { id: roomId }, data });
    await logRoom(`Kamar: ${name} diperbarui (kapasitas ${data.capacity} orang)\nNama sebelumnya: ${exists.name}\nLokasi: ${data.location ?? "-"}\nCatatan: ${data.notes ?? "-"}`, auth.user.id);
  } else {
    await prisma.kamar.create({ data });
    await logRoom(`Kamar: ${name} ditambahkan (kapasitas ${data.capacity} orang)\nLokasi: ${data.location ?? "-"}\nCatatan: ${data.notes ?? "-"}`, auth.user.id);
  }

  refresh();
  return { ok: true };
}

export async function deleteRoomAction(roomId: string): Promise<ActionResult> {
  const auth = await authorizeEditor();
  if (!auth.ok) return { ok: false, message: auth.error };

  const room = await prisma.kamar.findUnique({ where: { id: roomId } });
  if (!room) return { ok: false, message: "Kamar sudah tidak ada." };

  const occupants = await prisma.resident.count({ where: { kamarId: roomId, status: "aktif" } });
  if (occupants > 0)
    return { ok: false, message: "Kamar masih dihuni. Keluarkan penghuninya dulu." };

  await prisma.kamar.delete({ where: { id: roomId } });
  await logRoom(`Kamar: ${room.name} dihapus\nKapasitas: ${room.capacity} orang\nLokasi: ${room.location ?? "-"}`, auth.user.id);
  refresh();
  return { ok: true };
}

/** Menempatkan, memindahkan, atau mengeluarkan penghuni dari kamar (roomId null = keluarkan). */
export async function assignRoomAction(
  residentId: string,
  roomId: string | null,
): Promise<ActionResult> {
  const auth = await authorizeEditor();
  if (!auth.ok) return { ok: false, message: auth.error };

  const resident = await prisma.resident.findUnique({
    where: { id: residentId },
    include: { kamar: { select: { name: true } } },
  });
  if (!resident) return { ok: false, message: "Data penghuni tidak ditemukan." };
  if (resident.status !== "aktif")
    return { ok: false, message: "Hanya penghuni berstatus aktif yang bisa ditempatkan di kamar." };

  const oldName = resident.kamar?.name ?? null;
  let newName: string | null = null;

  if (roomId) {
    const room = await prisma.kamar.findUnique({ where: { id: roomId } });
    if (!room) return { ok: false, message: "Kamar tidak ditemukan." };
    const taken = await prisma.resident.count({
      where: { kamarId: roomId, status: "aktif", id: { not: residentId } },
    });
    if (taken >= room.capacity)
      return { ok: false, message: `Kamar ${room.name} sudah penuh (${room.capacity} orang).` };
    newName = room.name;
  }

  if (resident.kamarId === roomId) return { ok: true };

  await prisma.$transaction([
    prisma.resident.update({ where: { id: residentId }, data: { kamarId: roomId } }),
    prisma.historyEntry.create({
      data: {
        action: "ubah",
        summary: `Kamar: ${oldName ?? "belum ada"} → ${newName ?? "dikeluarkan dari kamar"}\nKamar lama: ${oldName ?? "-"}\nKamar baru: ${newName ?? "-"}`,
        residentName: resident.fullName,
        residentId,
        actorId: auth.user.id,
      },
    }),
  ]);

  refresh();
  return { ok: true };
}
