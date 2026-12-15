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

let admin;
let nomor = 0;
const id = () => `dummy-m-${++nomor}`;

async function sisip(tabel, baris) {
  const kolom = Object.keys(baris);
  await db.query(
    `INSERT INTO ${tabel} (${kolom.map((k) => `"${k}"`).join(", ")})
     VALUES (${kolom.map((_, i) => `$${i + 1}`).join(", ")})`,
    Object.values(baris),
  );
}

// catat ke Riwayat
const riwayat = (summary, waktu, p) =>
  sisip("history_entries", {
    id: id(),
    action: "ubah",
    summary,
    residentName: p?.fullName ?? "Jadwal medis",
    residentId: p?.id ?? null,
    actorId: admin.id,
    createdAt: waktu,
  });

try {
  await db.query("BEGIN");
  [admin] = await q("SELECT id FROM users WHERE role = 'admin' LIMIT 1");
  if (!admin) throw new Error("Akun admin tidak ada.");

  // bersihkan dummy medis
  for (const t of ["medical_conditions", "medical_checkups", "medical_schedules"]) {
    await db.query(`DELETE FROM ${t} WHERE id LIKE 'dummy-%'`);
  }
  await db.query(`DELETE FROM history_entries WHERE id LIKE 'dummy-%'
    AND (summary LIKE 'Medis:%' OR summary LIKE 'Jadwal:%')`);

  const penghuni = await q(`SELECT id, "fullName" FROM residents
    WHERE status = 'aktif' ORDER BY "fullName"`);

  const penyakit = [
    "Hipertensi",
    "Diabetes tipe 2",
    "Asam urat",
    "Kolesterol tinggi",
    "Katarak",
    "Osteoartritis",
  ];

  for (const [i, p] of penghuni.entries()) {
    const nama = penyakit[i % penyakit.length];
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
    await riwayat(`Medis: riwayat penyakit "${nama}" ditambahkan`, hari(-20, 10), p);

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
    await riwayat(`Medis: hasil check-up ${tanggal} dicatat`, hari(-3 - i * 3, 11), p);
  }

  const jadwal = [
    [-14, "kontrol", "selesai", "RS Umum"],
    [-6, "checkup", "selesai", "Puskesmas"],
    [3, "kontrol", "terjadwal", "RS Umum"],
    [10, "vaksin", "terjadwal", "Puskesmas"],
    [21, "checkup", "terjadwal", "Klinik Pratama"],
  ];
  for (const [i, [selisih, kind, status, facility]] of jadwal.entries()) {
    const scheduleId = id();
    await sisip("medical_schedules", {
      id: scheduleId,
      scheduledAt: hari(selisih),
      facility,
      kind,
      status,
      notes: "Data dummy",
      updatedAt: new Date(),
    });
    const peserta = penghuni.slice(i * 4, i * 4 + 4);
    for (const p of peserta) {
      await sisip("medical_schedule_residents", { scheduleId, residentId: p.id });
    }
    await riwayat(
      `Jadwal: kunjungan ke ${facility} (${peserta.length} penghuni) ditambahkan`,
      hari(Math.min(selisih - 5, -1), 13),
    );
  }

  await db.query("COMMIT");
  console.log(`Data medis terisi untuk ${penghuni.length} penghuni.`);
} catch (error) {
  await db.query("ROLLBACK");
  throw error;
} finally {
  await db.end();
}