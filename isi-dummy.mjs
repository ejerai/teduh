import "dotenv/config";
import pg from "pg";

const db = new pg.Client({ connectionString: process.env.DATABASE_URL });
await db.connect();
const q = async (sql, data = []) => (await db.query(sql, data)).rows;

const hari = (n, jam = 9) => {
  const d = new Date();
  d.setDate(d.getDate() + n);
  d.setHours(jam, 0, 0, 0);
  return d;
};
const tgl = (n) => hari(n).toISOString().slice(0, 10);
const pilih = (daftar, i) => daftar[i % daftar.length];

async function sisip(tabel, baris) {
  const kolom = Object.keys(baris);
  await db.query(
    `INSERT INTO ${tabel} (${kolom.map((k) => `"${k}"`).join(", ")})
     VALUES (${kolom.map((_, i) => `$${i + 1}`).join(", ")})`,
    Object.values(baris),
  );
}

let admin;
let nomor = 0;
const id = () => `dummy-${++nomor}`;

// catat ke Riwayat
const riwayat = (summary, penghuni, nama, waktu, action = "ubah") =>
  sisip("history_entries", {
    id: id(),
    action,
    summary,
    residentName: penghuni?.fullName ?? nama,
    residentId: penghuni?.id ?? null,
    actorId: admin.id,
    createdAt: waktu,
  });

async function hapusDummy() {
  for (const t of [
    "history_entries",
    "medical_conditions",
    "medical_checkups",
    "medical_schedules",
    "financial_transactions",
    "care_records",
    "rooms",
  ]) {
    await db.query(`DELETE FROM ${t} WHERE id LIKE 'dummy-%'`);
  }
}

async function isi() {
  const penghuni = await q(`SELECT * FROM residents WHERE status = 'aktif' ORDER BY "fullName"`);
  if (penghuni.length === 0) throw new Error("Tidak ada penghuni aktif.");

  // ganti transaksi dan layanan lama
  await db.query("DELETE FROM financial_transactions");
  await db.query("DELETE FROM care_records");

  // kamar mengikuti Denah
  const denah = await q("SELECT * FROM denah_rooms ORDER BY code");
  let urut = 0;
  for (const d of denah) {
    const isiKamar = penghuni.filter((p) => p.roomId === d.id);
    for (let i = 0; i < isiKamar.length; i += 2) {
      const dua = isiKamar.slice(i, i + 2);
      const kamar = {
        id: id(),
        name: `${d.code}-${"ABCD"[i / 2] ?? i / 2 + 1}`,
        location: d.name,
        capacity: dua.length,
      };
      await sisip("rooms", kamar);
      for (const p of dua) {
        await db.query('UPDATE residents SET "kamarId" = $1 WHERE id = $2', [kamar.id, p.id]);
        const waktu = hari(-30, 8 + (urut++ % 8));
        await riwayat(`Kamar: belum ada → ${kamar.name}`, p, null, waktu);
        await riwayat(`Ditempatkan di ${d.code} (${d.name})`, p, null, waktu);
      }
    }
  }

  // penyakit dan check-up
  const penyakit = [
    "Hipertensi",
    "Diabetes tipe 2",
    "Asam urat",
    "Kolesterol tinggi",
    "Katarak",
    "Osteoartritis",
  ];
  for (const [i, p] of penghuni.entries()) {
    const nama = pilih(penyakit, i);
    await sisip("medical_conditions", {
      id: id(),
      name: nama,
      status: i % 3 === 0 ? "terkontrol" : "aktif",
      diagnosedAt: tgl(-200 - i * 15),
      medication: "Sesuai resep dokter",
      notes: "Data dummy",
      residentId: p.id,
      updatedAt: new Date(),
    });
    await riwayat(`Medis: riwayat penyakit "${nama}" ditambahkan`, p, null, hari(-20, 10));

    // sebagian belum check-up
    if (i % 5 === 4) continue;
    const tanggal = tgl(-3 - i * 3);
    await sisip("medical_checkups", {
      id: id(),
      checkupDate: tanggal,
      facility: "Puskesmas",
      doctorName: "dr. Contoh",
      systolic: 118 + (i % 6) * 5,
      diastolic: 76 + (i % 4) * 3,
      pulse: 70 + (i % 8) * 2,
      weightKg: 48 + (i % 10) * 2,
      bloodSugar: 95 + (i % 7) * 12,
      cholesterol: 170 + (i % 6) * 9,
      uricAcid: 4.5 + (i % 5) * 0.6,
      conclusion: "Kondisi stabil (data dummy)",
      residentId: p.id,
    });
    await riwayat(`Medis: hasil check-up ${tanggal} dicatat`, p, null, hari(-3 - i * 3, 11));
  }

  // jadwal kunjungan
  const jadwal = [
    [-14, "kontrol", "selesai", "RS Umum"],
    [-6, "checkup", "selesai", "Puskesmas"],
    [3, "kontrol", "terjadwal", "RS Umum"],
    [10, "vaksin", "terjadwal", "Puskesmas"],
    [21, "checkup", "terjadwal", "Klinik Pratama"],
  ];
  for (const [i, [selisih, kind, status, facility]] of jadwal.entries()) {
    const jadwalId = id();
    await sisip("medical_schedules", {
      id: jadwalId,
      scheduledAt: hari(selisih),
      facility,
      kind,
      status,
      notes: "Data dummy",
      updatedAt: new Date(),
    });
    const peserta = penghuni.slice(i * 4, i * 4 + 4);
    for (const p of peserta) {
      await sisip("medical_schedule_residents", { scheduleId: jadwalId, residentId: p.id });
    }
    await riwayat(
      `Jadwal: kunjungan ke ${facility} (${peserta.length} penghuni) ditambahkan`,
      null,
      "Jadwal medis",
      hari(Math.min(selisih - 5, -1), 13),
    );
  }

  // transaksi
  async function transaksi(type, category, amount, description, selisih, p, status = "lunas") {
    await sisip("financial_transactions", {
      id: id(),
      type,
      category,
      amount,
      description,
      paymentMethod: pilih(["tunai", "transfer", "qris"], nomor),
      status,
      transactionDate: tgl(selisih),
      residentId: p?.id ?? null,
      recordedById: admin.id,
      updatedAt: new Date(),
    });
    await riwayat(
      `Transaksi ${type}: ${description}`,
      p,
      "Kas panti",
      hari(selisih, 14),
      "transaksi",
    );
  }
  for (const [i, p] of penghuni.entries()) {
    const status = i % 6 === 5 ? "pending" : "lunas";
    await transaksi("pemasukan", "iuran_penghuni", 500000, `Iuran Desember: ${p.fullName}`, -(i % 12) - 1, p, status);
  }
  await transaksi("pemasukan", "donasi", 5000000, "Donasi yayasan", -10);
  await transaksi("pemasukan", "donasi", 1500000, "Donasi jemaat", -4);
  await transaksi("pengeluaran", "operasional", 3200000, "Belanja bahan makanan", -9);
  await transaksi("pengeluaran", "operasional", 850000, "Listrik dan air", -7);
  await transaksi("pengeluaran", "obat_kesehatan", 620000, "Obat rutin penghuni", -5);
  await transaksi("pengeluaran", "kebutuhan_penghuni", 400000, "Perlengkapan mandi", -2);

  // layanan dan perawatan
  const layanan = [
    ["pemeriksaan", "Cek tensi dan gula darah"],
    ["pemberian_obat", "Pemberian obat rutin"],
    ["kunjungan", "Kunjungan keluarga"],
    ["izin_keluar", "Izin keluar diantar petugas"],
  ];
  for (const [i, p] of penghuni.entries()) {
    const [type, title] = pilih(layanan, i);
    const waktu = hari(-(i % 14) - 1, 10);
    await sisip("care_records", {
      id: id(),
      type,
      title,
      notes: "Data dummy",
      occurredAt: waktu,
      residentId: p.id,
      recordedById: admin.id,
      updatedAt: new Date(),
    });
    await riwayat(`Layanan: ${title}`, p, null, waktu, "transaksi");
  }

  console.log(`Data dummy terisi untuk ${penghuni.length} penghuni.`);
}

try {
  await db.query("BEGIN");
  [admin] = await q("SELECT id FROM users WHERE role = 'admin' LIMIT 1");
  if (!admin) throw new Error("Akun admin tidak ada.");
  await hapusDummy();
  if (process.argv.includes("--hapus")) console.log("Data dummy dihapus.");
  else await isi();
  await db.query("COMMIT");
} catch (error) {
  await db.query("ROLLBACK");
  throw error;
} finally {
  await db.end();
}