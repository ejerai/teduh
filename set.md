import "dotenv/config";
import bcrypt from "bcryptjs";
import pg from "pg";

const [lama, baru, password] = process.argv.slice(2);
const db = new pg.Client({ connectionString: process.env.DATABASE_URL });
await db.connect();

if (!lama || !baru) {
  // daftar akun
  const { rows } = await db.query("SELECT email, role, active FROM users");
  console.table(rows);
} else if (password && password.length < 8) {
  console.log("Password minimal 8 karakter.");
} else {
  // password opsional
  const hash = password ? await bcrypt.hash(password, 10) : null;
  const { rowCount } = await db.query(
    'UPDATE users SET email = $1, "passwordHash" = COALESCE($2, "passwordHash") WHERE email = $3',
    [baru.trim().toLowerCase(), hash, lama],
  );
  console.log(rowCount ? "Akun diperbarui." : "Email lama tidak ditemukan.");
}

await db.end();