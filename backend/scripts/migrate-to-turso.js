const fs = require('node:fs');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');
const { createClient } = require('@libsql/client');
const dotenv = require('dotenv');

dotenv.config({ path: path.resolve(__dirname, '../.env') });

const LOCAL_DB_PATH = path.resolve(__dirname, '../database/caa_logistics.db');
const BACKUP_DIR = path.resolve(__dirname, '../database/backups');
const SCHEMA_PATH = path.resolve(__dirname, '../database/schema.sql');

const TABLES_IN_ORDER = [
  'users',
  'shipments',
  'shipment_timeline_events',
  'invoices',
  'support_tickets',
  'ticket_messages',
  'notifications',
];

function createTimestampedBackup() {
  if (!fs.existsSync(LOCAL_DB_PATH)) {
    throw new Error(`Local SQLite database not found at ${LOCAL_DB_PATH}`);
  }
  fs.mkdirSync(BACKUP_DIR, { recursive: true });
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const backupPath = path.join(BACKUP_DIR, `caa_logistics.pre-turso.${stamp}.db`);
  fs.copyFileSync(LOCAL_DB_PATH, backupPath);
  return backupPath;
}

async function migrateToTurso() {
  const tursoUrl = (process.env.TURSO_DATABASE_URL || '').trim();
  const tursoToken = (process.env.TURSO_AUTH_TOKEN || '').trim();

  if (!tursoUrl || !tursoToken) {
    console.error(
      'Missing TURSO_DATABASE_URL or TURSO_AUTH_TOKEN. Set both in backend/.env or environment variables.'
    );
    process.exit(1);
  }

  console.log('1. Creating pre-migration backup of local SQLite database...');
  const backupPath = createTimestampedBackup();
  console.log(`   Backup saved: ${backupPath}`);

  console.log('2. Reading local SQLite database (read-only)...');
  const localDb = new DatabaseSync(LOCAL_DB_PATH, { readOnly: true });

  console.log(`3. Connecting to Turso (${tursoUrl})...`);
  const turso = createClient({
    url: tursoUrl,
    authToken: tursoToken,
  });

  try {
    console.log('4. Applying database schema to Turso...');
    const schemaSql = fs.readFileSync(SCHEMA_PATH, 'utf8');
    await turso.executeMultiple(schemaSql);

    console.log('5. Migrating all existing records inside a transaction...');
    const localCounts = {};
    const tx = await turso.transaction('write');

    try {
      for (const table of TABLES_IN_ORDER) {
        const rows = localDb.prepare(`SELECT * FROM ${table}`).all();
        localCounts[table] = rows.length;

        if (rows.length === 0) {
          console.log(`   - ${table}: 0 rows (skipped)`);
          continue;
        }

        const columns = Object.keys(rows[0]);
        const placeholders = columns.map(() => '?').join(', ');
        const sql = `INSERT OR IGNORE INTO ${table} (${columns.join(', ')}) VALUES (${placeholders})`;

        for (const row of rows) {
          const args = columns.map((col) => (row[col] === undefined ? null : row[col]));
          await tx.execute({ sql, args });
        }

        console.log(`   - ${table}: transferred ${rows.length} row(s)`);
      }

      await tx.commit();
    } catch (err) {
      await tx.rollback();
      throw err;
    } finally {
      tx.close();
    }

    console.log('6. Verifying row counts between Local SQLite and Turso...');
    let allMatched = true;
    for (const table of TABLES_IN_ORDER) {
      const res = await turso.execute(`SELECT COUNT(*) AS count FROM ${table}`);
      const tursoCount = Number(res.rows[0]?.count ?? 0);
      const localCount = localCounts[table];
      const ok = tursoCount >= localCount;
      if (!ok) allMatched = false;
      console.log(
        `   [${ok ? 'OK' : 'MISMATCH'}] ${table}: local=${localCount}, turso=${tursoCount}`
      );
    }

    if (!allMatched) {
      throw new Error('Verification failed: one or more Turso tables have fewer rows than local SQLite.');
    }

    console.log('Migration and verification completed successfully.');
  } finally {
    localDb.close();
    turso.close();
  }
}

migrateToTurso().catch((err) => {
  console.error('Migration failed:', err);
  process.exit(1);
});
