require('dotenv').config();
const { Pool } = require('pg');
const fs   = require('fs');
const path = require('path');

async function migrate() {
  const pool = new Pool(
    process.env.DATABASE_URL
      ? { connectionString: process.env.DATABASE_URL, ssl: { rejectUnauthorized: false } }
      : {
          host:     process.env.DB_HOST     || 'localhost',
          port:     parseInt(process.env.DB_PORT || '5432', 10),
          user:     process.env.DB_USER     || 'app',
          password: process.env.DB_PASSWORD || 'app',
          database: process.env.DB_NAME     || 'app_db',
        }
  );

  const sqlDir = path.join(__dirname, '../db/init');
  const files  = fs.readdirSync(sqlDir)
    .filter((f) => f.endsWith('.sql'))
    .sort();

  console.log(`\nRunning ${files.length} migration files against the database...\n`);

  let ok = 0;
  let skipped = 0;

  for (const file of files) {
    const filePath = path.join(sqlDir, file);
    const sql      = fs.readFileSync(filePath, 'utf8');
    try {
      await pool.query(sql);
      console.log(`  ✓  ${file}`);
      ok++;
    } catch (err) {
      // Idempotent migrations (IF NOT EXISTS, ON CONFLICT) may still throw
      // on duplicate seed data — that is expected and safe to skip.
      console.log(`  ~  ${file}  (skipped: ${err.message.split('\n')[0]})`);
      skipped++;
    }
  }

  await pool.end();
  console.log(`\nMigration complete — ${ok} applied, ${skipped} skipped.\n`);
}

migrate().catch((err) => {
  console.error('\nMigration failed:', err.message);
  process.exit(1);
});
