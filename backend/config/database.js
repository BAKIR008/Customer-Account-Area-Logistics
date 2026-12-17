const fs = require('node:fs');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');
const env = require('./env');

const SCHEMA_PATH = path.resolve(__dirname, '../database/schema.sql');

let dbInstance = null;

function openDatabase(dbPath = env.RESOLVED_DB_PATH) {
  if (dbPath !== ':memory:') {
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  }
  const db = new DatabaseSync(dbPath);
  const schemaSql = fs.readFileSync(SCHEMA_PATH, 'utf8');
  db.exec(schemaSql);
  return db;
}

function getDb() {
  if (!dbInstance) {
    dbInstance = openDatabase();
  }
  return dbInstance;
}

function resetDbConnection(customPath) {
  if (dbInstance) {
    try {
      dbInstance.close();
    } catch {
      // ignore if already closed
    }
    dbInstance = null;
  }
  if (customPath) {
    dbInstance = openDatabase(customPath);
  }
  return getDb();
}

function withTransaction(fn) {
  const db = getDb();
  db.exec('BEGIN');
  try {
    const result = fn(db);
    db.exec('COMMIT');
    return result;
  } catch (err) {
    try {
      db.exec('ROLLBACK');
    } catch {
      // ignore rollback error
    }
    throw err;
  }
}

function checkDatabaseHealth() {
  const row = getDb().prepare('SELECT 1 AS ok').get();
  return row?.ok === 1;
}

module.exports = {
  getDb,
  openDatabase,
  resetDbConnection,
  withTransaction,
  checkDatabaseHealth,
};
