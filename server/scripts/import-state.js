import 'dotenv/config';
import fs from 'node:fs';
import bcrypt from 'bcryptjs';
import pg from 'pg';

const input = process.argv[2];
if (!input) throw new Error('Usage: node scripts/import-state.js <backup.json> [--replace]');
if (!process.env.DATABASE_URL || !process.env.ADMIN_EMAIL || !process.env.ADMIN_PASSWORD) {
  throw new Error('Set DATABASE_URL, ADMIN_EMAIL and ADMIN_PASSWORD before importing.');
}
const backup = JSON.parse(fs.readFileSync(input, 'utf8'));
const data = backup.state || backup;
for (const key of ['projects', 'project_media', 'construction_updates', 'enquiries']) {
  if (!Array.isArray(data[key])) throw new Error(`Backup is missing the ${key} array.`);
}
data.admins = [{ id: 1, email: process.env.ADMIN_EMAIL.trim().toLowerCase(), password_hash: bcrypt.hashSync(process.env.ADMIN_PASSWORD, 12), name: 'XLNC Prime Administrator' }];

const { Pool } = pg;
const pool = new Pool({ connectionString: process.env.DATABASE_URL, ...(process.env.PGSSLMODE === 'require' ? { ssl: { rejectUnauthorized: false } } : {}) });
try {
  await pool.query('CREATE TABLE IF NOT EXISTS xlnc_app_state (id INTEGER PRIMARY KEY CHECK (id = 1), payload JSONB NOT NULL, updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW())');
  const current = await pool.query('SELECT 1 FROM xlnc_app_state WHERE id = 1');
  if (current.rowCount && !process.argv.includes('--replace')) throw new Error('Database already has XLNC state. Pass --replace only when you intend to overwrite it.');
  await pool.query('INSERT INTO xlnc_app_state (id, payload) VALUES (1, $1::jsonb) ON CONFLICT (id) DO UPDATE SET payload = EXCLUDED.payload, updated_at = NOW()', [JSON.stringify(data)]);
  console.log('XLNC state import completed. Uploaded media files must be restored separately to UPLOADS_DIR.');
} finally {
  await pool.end();
}
