import "dotenv/config";
import pg from "pg";

const db = new pg.Client({ connectionString: process.env.DATABASE_URL });
await db.connect();
const q = async (sql, data = []) => (await db.query(sql, data)).rows;

try {
  await db.query("BEGIN");
  const [admin] = await q("SELECT id FROM users WHERE role = 'admin' LIMIT 1");
  if (!admin) throw new Error("Akun admin tidak ada.");

  // bersihkan dummy lama
  await db.query("DELETE FROM rooms WHERE id LIKE 'dummy-%'");
  await db.query(`DELETE FROM history_entries WHERE id LIKE 'dummy-%'
    AND (summary LIKE 'Kamar:%' OR summary LIKE 'Ditempatkan di%')`);

  const belum = await q(`SELECT id, "fullName" FROM residents
    WHERE status = 'aktif' AND "kamarId" IS NULL ORDER BY "fullName"`);

  // 30 kamar sendiri
  let ditempatkan = 0;
  for (let n = 1; n <= 30; n++) {
    const nama = `K-${String(n).padStart(2, "0")}`;
    const [kamar] = await q(
      `INSERT INTO rooms (id, name, capacity) VALUES ($1, $2, 1)
       ON CONFLICT (name) DO NOTHING RETURNING id`,
      [`dummy-k-${n}`, nama],
    );
    const p = kamar && belum[ditempatkan];
    if (!p) continue;
    await db.query('UPDATE residents SET "kamarId" = $1 WHERE id = $2', [kamar.id, p.id]);
    await db.query(
      `INSERT INTO history_entries (id, action, summary, "residentName", "residentId", "actorId")
       VALUES ($1, 'ubah', $2, $3, $4, $5)`,
      [`dummy-hk-${n}`, `Kamar: belum ada → ${nama}`, p.fullName, p.id, admin.id],
    );
    ditempatkan++;
  }

  await db.query("COMMIT");
  console.log(`${ditempatkan} penghuni ditempatkan.`);
} catch (error) {
  await db.query("ROLLBACK");
  throw error;
} finally {
  await db.end();
}