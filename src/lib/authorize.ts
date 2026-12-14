import { getSession } from "@/lib/session";

/** Pengguna yang boleh mengubah data. Pengasuh hanya boleh melihat. */
export async function authorizeEditor() {
  const user = await getSession();
  if (!user) return { ok: false, error: "Sesi berakhir. Silakan masuk lagi." } as const;
  if (user.role === "pengasuh")
    return { ok: false, error: "Peran Pengasuh hanya bisa melihat data." } as const;
  return { ok: true, user } as const;
}

export type ActionResult = { ok: true } | { ok: false; message: string };
