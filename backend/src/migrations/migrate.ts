import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { pool } from '../config/db.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export async function runMigrations() {
  console.log('[Migration] Running database migrations...');
  const migrations = ['001_initial_schema.sql', '002_account_types.sql'];

  for (const file of migrations) {
    const schemaPath = path.join(__dirname, file);
    const sql = fs.readFileSync(schemaPath, 'utf8');
    try {
      await pool.query(sql);
      console.log(`[Migration] Applied: ${file}`);
    } catch (error) {
      console.error(`[Migration] Failed: ${file}`, error);
      throw error;
    }
  }
  console.log('[Migration] All migrations applied successfully.');
}

// Allow standalone execution via `npm run migrate`
if (process.argv[1] && process.argv[1].endsWith('migrate.ts')) {
  runMigrations()
    .then(() => {
      console.log('[Migration] Done.');
      process.exit(0);
    })
    .catch(() => {
      process.exit(1);
    });
}

