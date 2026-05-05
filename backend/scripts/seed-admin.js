/**
 * Creates (or resets) the default backoffice admin account.
 * Run once after the DB is up:  node scripts/seed-admin.js
 *
 *   Email    : admin@123.com
 *   Password : admin
 *   Role     : owner
 */

require('dotenv').config({ path: require('path').join(__dirname, '../.env') });
const bcrypt = require('bcrypt');
const { pool } = require('../src/db');

async function main() {
  const email    = 'admin@123.com';
  const password = 'admin';
  const name     = 'Le Frais Admin';
  const role     = 'owner';

  const hash = await bcrypt.hash(password, 10);

  await pool.query(
    `INSERT INTO admin_users (email, password_hash, name, role, is_active)
     VALUES ($1, $2, $3, $4, true)
     ON CONFLICT (email) DO UPDATE
       SET password_hash = EXCLUDED.password_hash,
           name          = EXCLUDED.name,
           role          = EXCLUDED.role,
           is_active     = true,
           updated_at    = NOW()`,
    [email, hash, name, role]
  );

  console.log('✅  Admin account ready');
  console.log(`    Email    : ${email}`);
  console.log(`    Password : ${password}`);
  console.log(`    Role     : ${role}`);

  await pool.end();
}

main().catch((err) => {
  console.error('❌  Failed:', err.message);
  process.exit(1);
});
