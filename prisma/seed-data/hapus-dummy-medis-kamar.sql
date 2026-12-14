-- Menghapus SEMUA data dummy medis & kamar (baris dengan id berawalan "dummy-").
-- Data asli yang dimasukkan pengurus panti tidak disentuh.
-- Penghuni yang sedang ditempatkan di kamar dummy menjadi "belum punya kamar".

DO $$
BEGIN
  UPDATE residents SET "kamarId" = NULL WHERE "kamarId" LIKE 'dummy-%';
  DELETE FROM medical_schedules WHERE id LIKE 'dummy-%'; -- peserta ikut terhapus
  DELETE FROM medical_checkups  WHERE id LIKE 'dummy-%';
  DELETE FROM medical_conditions WHERE id LIKE 'dummy-%';
  DELETE FROM rooms WHERE id LIKE 'dummy-%';
END
$$;

SELECT 'sisa kamar' AS tabel, count(*) AS jumlah FROM rooms
UNION ALL SELECT 'sisa penyakit', count(*) FROM medical_conditions
UNION ALL SELECT 'sisa check-up', count(*) FROM medical_checkups
UNION ALL SELECT 'sisa jadwal', count(*) FROM medical_schedules;
