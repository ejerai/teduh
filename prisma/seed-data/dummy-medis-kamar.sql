-- =====================================================================
-- DATA DUMMY: 30 kamar, riwayat penyakit, medical check-up, jadwal RS/klinik
-- =====================================================================
-- PERINGATAN
--  * Semua isi file ini FIKTIF. Data medis dummy ini akan menempel pada
--    nama penghuni yang ASLI di database. Hapus sebelum panti memakai
--    sistem (jalankan hapus-dummy-medis-kamar.sql).
--  * Jalankan SETELAH migration.sql (20261128000000_medis_kamar) berhasil.
--  * Semua baris dummy memakai id berawalan "dummy-", jadi mudah dihapus
--    tanpa menyentuh data asli.
--  * Dijalankan sebagai satu blok: kalau ada yang gagal, tidak ada yang
--    tersimpan. Tidak bisa dijalankan dua kali (ada pengaman di awal).
--  * Memakai penghuni yang SUDAH ADA (status aktif). Tidak ada penghuni baru yang dibuat.
-- =====================================================================

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM rooms WHERE id LIKE 'dummy-%')
     OR EXISTS (SELECT 1 FROM medical_schedules WHERE id LIKE 'dummy-%')
     OR EXISTS (SELECT 1 FROM medical_conditions WHERE id LIKE 'dummy-%')
     OR EXISTS (SELECT 1 FROM medical_checkups WHERE id LIKE 'dummy-%') THEN
    RAISE EXCEPTION 'Data dummy sudah ada. Jalankan hapus-dummy-medis-kamar.sql dulu jika ingin mengulang.';
  END IF;

  -- ---------- 1. Kamar ----------
  -- 30 kamar sendiri (K-01..K-30). Dengan 22 penghuni aktif, 8 kamar kosong.
  INSERT INTO rooms (id, name, location, capacity, notes)
  SELECT
    'dummy-room-K-' || lpad(n::text, 2, '0'),
    'K-' || lpad(n::text, 2, '0'),
    CASE WHEN n <= 15 THEN 'Lantai 1, Sayap Timur' ELSE 'Lantai 1, Sayap Barat' END,
    1,
    CASE WHEN n <= 4 THEN 'Dekat ruang makan dan kamar mandi, cocok untuk kursi roda' END
  FROM generate_series(1, 30) AS n;

  -- ---------- 2. Penempatan penghuni ----------
  -- Satu penghuni aktif satu kamar. Yang butuh alat bantu berat dapat K-01 dst
  -- (paling dekat ruang makan), sisanya berurutan berdasarkan nama.
  -- Dengan 22 penghuni aktif: K-01..K-22 terisi, K-23..K-30 kosong (8 kamar).
  WITH singles AS (
    SELECT id,
      'K-' || lpad((row_number() OVER (
        ORDER BY CASE mobility
                   WHEN 'bed_rest' THEN 0
                   WHEN 'kursi_roda' THEN 1
                   WHEN 'tongkat' THEN 2
                   ELSE 3
                 END,
                 "fullName"
      ))::text, 2, '0') AS room_name
    FROM residents
    WHERE status = 'aktif' AND "kamarId" IS NULL
  )
  UPDATE residents r
  SET "kamarId" = rm.id
  FROM singles a
  JOIN rooms rm ON rm.name = a.room_name AND rm.id LIKE 'dummy-%'
  WHERE r.id = a.id;

  -- ---------- 3. Riwayat penyakit ----------
  -- Kunci n = urutan penghuni aktif berdasarkan nama.
  WITH r AS (
    SELECT id, row_number() OVER (ORDER BY "fullName") AS n
    FROM residents
    WHERE status = 'aktif'
  ),
  c(n, name, status, years_ago, medication, notes) AS (
    VALUES
      (1,  'Hipertensi',               'terkontrol', 8,  'Amlodipine 5 mg, 1x sehari',      NULL),
      (1,  'Osteoartritis lutut',      'aktif',      6,  'Paracetamol bila nyeri',          'Nyeri saat berjalan jauh'),
      (2,  'Diabetes melitus tipe 2',  'terkontrol', 10, 'Metformin 500 mg, 2x sehari',     'Gula darah dicek tiap bulan'),
      (3,  'Hipertensi',               'aktif',      5,  'Captopril 25 mg, 2x sehari',      'Tekanan darah masih naik turun'),
      (3,  'Kolesterol tinggi',        'terkontrol', 4,  'Simvastatin 10 mg malam hari',    NULL),
      (4,  'Katarak',                  'aktif',      2,  NULL,                              'Penglihatan kabur, perlu konsultasi mata'),
      (5,  'Riwayat stroke',           'terkontrol', 3,  'Aspirin 80 mg',                   'Lemah sisi kiri, terapi rutin'),
      (5,  'Hipertensi',               'terkontrol', 3,  'Amlodipine 10 mg',                NULL),
      (6,  'Asam urat',                'aktif',      7,  'Allopurinol 100 mg',              'Hindari jeroan dan kacang-kacangan'),
      (7,  'Osteoporosis',             'terkontrol', 4,  'Kalsium dan vitamin D',           NULL),
      (8,  'Gastritis',                'terkontrol', 2,  'Omeprazole 20 mg sebelum makan',  NULL),
      (9,  'Diabetes melitus tipe 2',  'aktif',      6,  'Glimepiride 2 mg pagi',           'Gula darah sering tinggi'),
      (9,  'Hipertensi',               'terkontrol', 6,  'Amlodipine 5 mg, 1x sehari',      NULL),
      (10, 'Demensia ringan',          'aktif',      2,  NULL,                              'Perlu pendampingan saat minum obat'),
      (11, 'Asma',                     'terkontrol', 20, 'Salbutamol inhaler bila sesak',   NULL),
      (12, 'Anemia',                   'sembuh',     1,  NULL,                              'Selesai terapi zat besi'),
      (13, 'Hipertensi',               'terkontrol', 9,  'Amlodipine 5 mg, 1x sehari',      NULL),
      (14, 'Gangguan pendengaran',     'aktif',      5,  NULL,                              'Bicara pelan dan jelas'),
      (15, 'Osteoartritis',            'aktif',      8,  'Meloxicam 7,5 mg bila perlu',     NULL),
      (15, 'Asam urat',                'terkontrol', 3,  'Allopurinol 100 mg',              NULL),
      (16, 'Pneumonia',                'sembuh',     1,  NULL,                              'Dirawat 5 hari, sudah pulih'),
      (17, 'Gagal jantung ringan',     'terkontrol', 4,  'Furosemide 20 mg pagi',           'Batasi garam dan cairan'),
      (18, 'Kolesterol tinggi',        'aktif',      2,  NULL,                              'Atur makanan rendah lemak'),
      (19, 'Infeksi saluran kemih',    'sembuh',     1,  NULL,                              NULL),
      (20, 'Hipertensi',               'aktif',      7,  'Captopril 25 mg, 2x sehari',      'Tensi dipantau tiap minggu'),
      (21, 'Diabetes melitus tipe 2',  'terkontrol', 12, 'Metformin 500 mg, 2x sehari',     NULL),
      (22, 'Katarak',                  'terkontrol', 3,  NULL,                              'Sudah operasi mata kanan')
  )
  INSERT INTO medical_conditions
    (id, name, status, "diagnosedAt", medication, notes, "updatedAt", "residentId")
  SELECT
    'dummy-cond-' || r.n || '-' || row_number() OVER (PARTITION BY r.n ORDER BY c.name),
    c.name,
    c.status::"ConditionStatus",
    (current_date - (c.years_ago * 365))::date,
    c.medication,
    c.notes,
    now(),
    r.id
  FROM c
  JOIN r ON r.n = c.n;

  -- ---------- 4. Medical check-up ----------
  -- Tiap penghuni aktif punya 2 hasil (sekitar 8 bulan lalu dan 1-3 bulan lalu).
  -- Penghuni urutan kelipatan 7 hanya punya yang lama, supaya kartu "Perlu check-up" ada isinya.
  WITH r AS (
    SELECT id, gender, row_number() OVER (ORDER BY "fullName") AS n
    FROM residents
    WHERE status = 'aktif'
  ),
  base AS (
    SELECT r.id, r.gender, r.n, k,
      CASE k
        WHEN 1 THEN current_date - (240 + (r.n * 5) % 40)::int
        ELSE current_date - (20 + (r.n * 7) % 60)::int
      END AS d,
      (hashtext(r.id || k || 'a') & 2147483647) AS h1,
      (hashtext(r.id || k || 'b') & 2147483647) AS h2,
      (hashtext(r.id || k || 'c') & 2147483647) AS h3,
      (hashtext(r.id || 'w')      & 2147483647) AS hw,
      (hashtext(r.id || k || 'e') & 2147483647) AS h5,
      (hashtext(r.id || k || 'f') & 2147483647) AS h6,
      (hashtext(r.id || k || 'g') & 2147483647) AS h7,
      (hashtext(r.id || k || 'h') & 2147483647) AS h8
    FROM r
    CROSS JOIN generate_series(1, 2) AS k
    WHERE NOT (k = 2 AND r.n % 7 = 0)
  ),
  v AS (
    SELECT id, n, k, d, h8,
      108 + h1 % 58 AS systolic,
      65 + h2 % 30 AS diastolic,
      60 + h3 % 30 AS pulse,
      round((40 + (hw % 300) / 10.0 + k * 0.4)::numeric, 1)::double precision AS weight,
      CASE WHEN n IN (2, 9, 21) THEN 150 + h5 % 90 ELSE 85 + h5 % 80 END AS sugar,
      150 + h6 % 110 AS chol,
      CASE WHEN n IN (6, 15)
        THEN round((7.0 + (h7 % 20) / 10.0)::numeric, 1)::double precision
        ELSE round((3.5 + (h7 % 40) / 10.0)::numeric, 1)::double precision
      END AS uric
    FROM base
  )
  INSERT INTO medical_checkups
    (id, "checkupDate", facility, "doctorName", systolic, diastolic, pulse, "weightKg",
     "bloodSugar", cholesterol, "uricAcid", conclusion, "residentId")
  SELECT
    'dummy-chk-' || n || '-' || k,
    d,
    (ARRAY['Klinik Pratama Sehat Sentosa', 'RS Umum Harapan Sehat', 'Puskesmas Kecamatan'])[1 + h8 % 3],
    (ARRAY['dr. Andi Pratama', 'dr. Siska Lestari, Sp.PD', 'dr. Budi Santoso'])[1 + (h8 / 3) % 3],
    systolic, diastolic, pulse, weight, sugar, chol, uric,
    CASE
      WHEN systolic >= 140 THEN 'Tekanan darah tinggi. Lanjutkan obat dan kontrol rutin.'
      WHEN sugar >= 180 THEN 'Gula darah tinggi. Atur pola makan dan kontrol ke dokter.'
      WHEN chol >= 240 THEN 'Kolesterol tinggi. Kurangi makanan berlemak.'
      ELSE 'Kondisi umum baik. Lanjutkan pola hidup sehat.'
    END,
    id
  FROM v;

  -- ---------- 5. Jadwal rumah sakit / klinik ----------
  -- Jam disimpan UTC; 02:00 UTC = 09:00 WIB. Tanggal dihitung dari hari ini supaya selalu segar.
  INSERT INTO medical_schedules (id, "scheduledAt", facility, kind, status, notes, "updatedAt") VALUES
    ('dummy-jadwal-1', (current_date - 75)::timestamp + interval '2 hours',  'Klinik Pratama Sehat Sentosa', 'checkup',  'selesai',   'Check-up semester pertama, kelompok A',            now()),
    ('dummy-jadwal-2', (current_date - 30)::timestamp + interval '2 hours',  'Klinik Pratama Sehat Sentosa', 'checkup',  'selesai',   'Check-up semester pertama, kelompok B',            now()),
    ('dummy-jadwal-3', (current_date - 12)::timestamp + interval '3 hours',  'RS Umum Harapan Sehat',        'kontrol',  'batal',     'Dokter berhalangan, dijadwalkan ulang',            now()),
    ('dummy-jadwal-4', (current_date + 4)::timestamp  + interval '1 hour',   'RS Umum Harapan Sehat',        'kontrol',  'terjadwal', 'Kontrol diabetes dan hipertensi. Berangkat 07.00.', now()),
    ('dummy-jadwal-5', (current_date + 11)::timestamp + interval '0 hours',  'Puskesmas Kecamatan',          'vaksin',   'terjadwal', 'Vaksin influenza tahunan untuk semua penghuni.',   now()),
    ('dummy-jadwal-6', (current_date + 25)::timestamp + interval '2 hours',  'RS Mata Cahaya Sehat',         'kontrol',  'terjadwal', 'Konsultasi mata, bawa kacamata lama.',             now()),
    ('dummy-jadwal-7', (current_date + 40)::timestamp + interval '2 hours',  'Klinik Pratama Sehat Sentosa', 'checkup',  'terjadwal', 'Check-up susulan untuk yang belum periksa.',       now());

  WITH r AS (
    SELECT id, row_number() OVER (ORDER BY "fullName") AS n
    FROM residents
    WHERE status = 'aktif'
  ),
  pick(sched, cond) AS (
    VALUES
      ('dummy-jadwal-1', 'n <= 11'),
      ('dummy-jadwal-2', 'n >= 12'),
      ('dummy-jadwal-3', 'n in (2, 9, 21)'),
      ('dummy-jadwal-4', 'n in (2, 3, 9, 20, 21)'),
      ('dummy-jadwal-5', 'all'),
      ('dummy-jadwal-6', 'n in (4, 22)'),
      ('dummy-jadwal-7', 'n % 7 = 0')
  )
  INSERT INTO medical_schedule_residents ("scheduleId", "residentId")
  SELECT p.sched, r.id
  FROM pick p
  JOIN r ON CASE p.cond
    WHEN 'n <= 11'                 THEN r.n <= 11
    WHEN 'n >= 12'                 THEN r.n >= 12
    WHEN 'n in (2, 9, 21)'         THEN r.n IN (2, 9, 21)
    WHEN 'n in (2, 3, 9, 20, 21)'  THEN r.n IN (2, 3, 9, 20, 21)
    WHEN 'all'                     THEN true
    WHEN 'n in (4, 22)'            THEN r.n IN (4, 22)
    WHEN 'n % 7 = 0'               THEN r.n % 7 = 0
  END;
END
$$;

-- Ringkasan (jalankan terpisah kalau mau lihat angkanya saja):
--   SELECT count(*) AS kamar_total,
--          count(*) FILTER (WHERE NOT EXISTS (SELECT 1 FROM residents r WHERE r."kamarId" = rooms.id)) AS kamar_kosong
--   FROM rooms WHERE id LIKE 'dummy-%';

-- Hasil akhir: setiap penghuni aktif beserta kamarnya (22 baris jika penghuni aktif ada 22).
SELECT r."fullName" AS penghuni, COALESCE(rm.name, '(belum berkamar)') AS kamar, rm.location AS lokasi
FROM residents r
LEFT JOIN rooms rm ON rm.id = r."kamarId"
WHERE r.status = 'aktif'
ORDER BY rm.name NULLS LAST, r."fullName";