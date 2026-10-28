import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { pool } from '../config/db.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export async function runMigrations() {
  console.log('[Migration] Running database migrations...');
  const schemaPath = path.join(__dirname, '001_initial_schema.sql');
  const sql = fs.readFileSync(schemaPath, 'utf8');

  try {
    await pool.query(sql);
    console.log('[Migration] Database migrations applied successfully.');
  } catch (error) {
    console.error('[Migration] Failed to run database migrations:', error);
    throw error;
  }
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

