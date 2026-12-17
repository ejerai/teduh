import { describe, categoryLabel, objectName, wibDay, wibParts, type HistoryCategory } from "@/lib/history-meta";
import type { HistoryEntry } from "@/types/history";

const BRAND: [number, number, number] = [47, 107, 245];

export interface ActivityRow {
  waktu: string;
  kategori: string;
  aksi: string;
  objek: string;
  ringkasan: string;
  detail: string[];
  petugas: string;
  peran: string;
}

export function filterActivity(
  entries: HistoryEntry[],
  categories: HistoryCategory[],
  from: string,
  to: string,
): ActivityRow[] {
  return entries
    .filter((e) => {
      const day = wibDay(e.timestamp);
      return (!from || day >= from) && (!to || day <= to) && categories.includes(describe(e).category);
    })
    .sort((a, b) => b.timestamp.localeCompare(a.timestamp))
    .map((e) => {
      const info = describe(e);
      const { tanggal, jam } = wibParts(e.timestamp);
      return {
        waktu: `${tanggal} ${jam}`,
        kategori: categoryLabel[info.category],
        aksi: info.verb,
        objek: objectName(e),
        ringkasan: info.title,
        detail: info.details.map((d) => (d.label ? `${d.label}: ${d.value}` : d.value)),
        petugas: e.actor,
        peran: e.role,
      };
    });
}

const cell = (v: string) => `"${v.replace(/"/g, '""')}"`;

export function buildActivityCsv(rows: ActivityRow[]) {
  const header = ["No", "Tanggal", "Jam", "Kategori", "Aksi", "Penghuni / objek", "Ringkasan", "Detail", "Petugas", "Peran"];
  const lines = rows.map((r, i) => {
    const [tanggal, jam] = r.waktu.split(" ");
    return [String(i + 1), tanggal, jam, r.kategori, r.aksi, r.objek, r.ringkasan, r.detail.join("; "), r.petugas, r.peran]
      .map(cell)
      .join(",");
  });
  return "\uFEFF" + [header.map(cell).join(","), ...lines].join("\r\n");
}

export async function buildActivityPdf(title: string, period: string, rows: ActivityRow[]) {
  const [{ jsPDF }, { autoTable }] = await Promise.all([import("jspdf"), import("jspdf-autotable")]);
  const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 10;

  const printedAt = new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Jakarta",
  }).format(new Date());

  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.text(title, margin, 14);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.setTextColor(90);
  doc.text("Panti Jompo Kemah Beth Shalom", margin, 20);
  doc.text(`Dicetak ${printedAt}  |  Periode: ${period}  |  ${rows.length} aktivitas`, margin, 25.5);

  autoTable(doc, {
    startY: 30,
    margin: { left: margin, right: margin, bottom: 14 },
    head: [["No", "Waktu", "Kategori", "Aksi", "Penghuni / objek", "Aktivitas dan detail", "Petugas"]],
    body: rows.map((r, i) => [
      i + 1,
      r.waktu,
      r.kategori,
      r.aksi,
      r.objek,
      [r.ringkasan, ...r.detail].join("\n"),
      r.petugas,
    ]),
    theme: "grid",
    styles: { font: "helvetica", fontSize: 8, cellPadding: 1.8, lineColor: [225, 228, 235], lineWidth: 0.2, textColor: 30, valign: "top" },
    headStyles: { fillColor: BRAND, textColor: 255, fontStyle: "bold" },
    alternateRowStyles: { fillColor: [247, 248, 251] },
    columnStyles: {
      0: { cellWidth: 8, halign: "center" },
      1: { cellWidth: 26 },
      2: { cellWidth: 22 },
      3: { cellWidth: 24 },
      4: { cellWidth: 40 },
      5: { cellWidth: "auto" },
      6: { cellWidth: 28 },
    },
  });

  const pages = doc.getNumberOfPages();
  doc.setFontSize(8);
  doc.setTextColor(120);
  for (let p = 1; p <= pages; p++) {
    doc.setPage(p);
    doc.text(`Halaman ${p} dari ${pages}`, pageWidth - margin, pageHeight - 6, { align: "right" });
    doc.text("Teduh - Kemah Beth Shalom", margin, pageHeight - 6);
  }
  return doc;
}