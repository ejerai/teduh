import type { HistoryEntry } from "@/types/history";

export type HistoryCategory = "penghuni" | "transaksi" | "layanan" | "medis" | "jadwal" | "kamar";

export const categoryLabel: Record<HistoryCategory, string> = {
  penghuni: "Penghuni",
  transaksi: "Transaksi",
  layanan: "Layanan",
  medis: "Medis",
  jadwal: "Jadwal medis",
  kamar: "Kamar",
};

export function categoryOf(e: Pick<HistoryEntry, "action" | "summary" | "residentName">): HistoryCategory {
  const s = e.summary;
  if (s.startsWith("Medis:")) return "medis";
  if (s.startsWith("Jadwal:")) return "jadwal";
  if (s.startsWith("Kamar:") || e.residentName === "Kamar") return "kamar";
  if (e.action === "transaksi") {
    return /^(Pemasukan|Pengeluaran|Perbarui transaksi|Hapus transaksi)/.test(s) ? "transaksi" : "layanan";
  }
  return "penghuni";
}

export type HistoryVerb =
  | "Ditambahkan"
  | "Diperbarui"
  | "Dihapus"
  | "Ditempatkan"
  | "Dipindahkan"
  | "Dikeluarkan"
  | "Status diubah"
  | "Berkas"
  | "Diubah";

function verbOf(e: HistoryEntry, category: HistoryCategory, head: string): HistoryVerb {
  const h = head.toLowerCase();
  if (e.action === "tambah") return "Ditambahkan";
  if (e.action === "hapus" || (category !== "penghuni" && /\bdihapus\b|^hapus /.test(h))) return "Dihapus";
  if (e.action === "berkas") return "Berkas";
  if (category === "kamar" && h.includes("→")) {
    if (h.includes("dikeluarkan dari kamar")) return "Dikeluarkan";
    if (h.includes("belum ada →")) return "Ditempatkan";
    return "Dipindahkan";
  }
  if (category !== "penghuni") {
    if (/\bdiperbarui\b|^perbarui |dijadwalkan ulang$/.test(h)) return "Diperbarui";
    if (/ditandai selesai$|dibatalkan$/.test(h)) return "Status diubah";
    if (/\bditambahkan\b|\bdicatat\b/.test(h)) return "Ditambahkan";
  }
  if (e.action === "transaksi") return "Ditambahkan";
  return "Diubah";
}

export interface HistoryInfo {
  category: HistoryCategory;
  verb: HistoryVerb;
  title: string;
  details: { label: string; value: string }[];
}

export function describe(e: HistoryEntry): HistoryInfo {
  const category = categoryOf(e);
  const [head, ...rest] = e.summary.split("\n");
  const title = head.replace(/^(Medis|Jadwal|Kamar): /, "");
  const details = rest
    .map((line) => {
      const i = line.indexOf(": ");
      return i < 0 ? { label: "", value: line } : { label: line.slice(0, i), value: line.slice(i + 2) };
    })
    .filter((d) => d.value.trim() !== "");
  return {
    category,
    verb: verbOf(e, category, head),
    title: title.charAt(0).toUpperCase() + title.slice(1),
    details,
  };
}

export function objectName(e: HistoryEntry) {
  if (e.residentId) return e.residentName;
  if (e.residentName === "Kamar") return "Data kamar";
  return e.residentName;
}

const WIB = "Asia/Jakarta";

export function wibDay(iso: string) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: WIB }).format(new Date(iso));
}

export function wibParts(iso: string) {
  const parts = new Intl.DateTimeFormat("id-ID", {
    timeZone: WIB,
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date(iso));
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  return {
    tanggal: `${get("day")}/${get("month")}/${get("year")}`,
    jam: `${get("hour")}:${get("minute")}`,
  };
}