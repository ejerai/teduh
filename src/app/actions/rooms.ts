"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";

export type RoomActionResult =
  | { ok: true; message: string }
  | { ok: false; message: string };

export async function assignResidentToRoomAction(
  residentId: string,
  roomId: string | null,
): Promise<RoomActionResult> {
  const user = await getSession();
  if (!user) {
    return { ok: false, message: "Sesi berakhir. Silakan masuk lagi." };
  }
  if (user.role === "pengasuh") {
    return {
      ok: false,
      message: "Peran Pengasuh hanya bisa melihat denah kamar.",
    };
  }

  const resident = await prisma.resident.findUnique({
    where: { id: residentId },
    include: { room: { select: { id: true, code: true, name: true } } },
  });
  if (!resident) {
    return { ok: false, message: "Penghuni tidak ditemukan." };
  }

  if (roomId === null) {
    if (!resident.roomId) {
      return { ok: true, message: "Penghuni belum menempati kamar." };
    }
    const prevRoom = resident.room;
    await prisma.$transaction(async (tx) => {
      await tx.resident.update({
        where: { id: residentId },
        data: { roomId: null },
      });
      await tx.historyEntry.create({
        data: {
          action: "ubah",
          summary: `Dikeluarkan dari ${prevRoom?.code ?? ""} (${prevRoom?.name ?? "kamar"})`,
          residentName: resident.fullName,
          residentId: resident.id,
          actorId: user.id,
        },
      });
    });
    revalidatePath("/", "layout");
    return { ok: true, message: `${resident.fullName} dikeluarkan dari kamar.` };
  }

  const targetRoom = await prisma.room.findUnique({
    where: { id: roomId },
    include: {
      residents: {
        where: { status: "aktif" },
        select: { id: true },
      },
    },
  });

  if (!targetRoom) {
    return { ok: false, message: "Kamar tujuan tidak ditemukan." };
  }
  if (targetRoom.type === "fasilitas" || targetRoom.capacity <= 0) {
    return { ok: false, message: "Ruangan ini adalah fasilitas umum, bukan kamar hunian." };
  }
  if (resident.roomId === targetRoom.id) {
    return { ok: true, message: `${resident.fullName} sudah berada di kamar ini.` };
  }
  if (targetRoom.residents.length >= targetRoom.capacity) {
    return {
      ok: false,
      message: `${targetRoom.name} sudah penuh (${targetRoom.residents.length}/${targetRoom.capacity}).`,
    };
  }

  const summary = resident.room
    ? `Pindah kamar dari ${resident.room.code} ke ${targetRoom.code} (${targetRoom.name})`
    : `Ditempatkan di ${targetRoom.code} (${targetRoom.name})`;

  await prisma.$transaction(async (tx) => {
    await tx.resident.update({
      where: { id: residentId },
      data: { roomId: targetRoom.id },
    });
    await tx.historyEntry.create({
      data: {
        action: "ubah",
        summary,
        residentName: resident.fullName,
        residentId: resident.id,
        actorId: user.id,
      },
    });
  });

  revalidatePath("/", "layout");
  return {
    ok: true,
    message: `${resident.fullName} ditempatkan di ${targetRoom.code}.`,
  };
}
