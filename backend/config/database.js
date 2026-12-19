const fs = require('node:fs');
const path = require('node:path');
const { fileURLToPath } = require('node:url');
const { createClient } = require('@libsql/client');
const env = require('./env');

const SCHEMA_PATH = path.resolve(__dirname, '../database/schema.sql');

let clientInstance = null;
let schemaReadyPromise = null;

function createDbClient(customUrl) {
  const url = env.resolveLibsqlUrl(customUrl);
  const isRemote =
    url.startsWith('libsql://') || url.startsWith('https://') || url.startsWith('http://');

  if (!isRemote && url !== ':memory:' && url.startsWith('file:') && url !== 'file::memory:') {
    const filePath = fileURLToPath(url);
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
  }

  if (isRemote && !env.TURSO_AUTH_TOKEN) {
    throw new Error('TURSO_AUTH_TOKEN is required when connecting to a remote Turso database.');
  }

  return createClient({
    url,
    ...(isRemote ? { authToken: env.TURSO_AUTH_TOKEN } : {}),
  });
}

function getClient() {
  if (!clientInstance) {
    clientInstance = createDbClient();
  }
  return clientInstance;
}

async function ensureSchema() {
  if (!schemaReadyPromise) {
    schemaReadyPromise = (async () => {
      const client = getClient();
      const schemaSql = fs.readFileSync(SCHEMA_PATH, 'utf8');
      await client.executeMultiple(schemaSql);
    })().catch((err) => {
      schemaReadyPromise = null;
      throw err;
    });
  }
  return schemaReadyPromise;
}

async function resetDbConnection(customPathOrUrl) {
  if (clientInstance) {
    try {
      clientInstance.close();
    } catch {
      // ignore close errors
    }
    clientInstance = null;
  }
  schemaReadyPromise = null;
  if (customPathOrUrl) {
    clientInstance = createDbClient(customPathOrUrl);
    await ensureSchema();
  }
  return clientInstance;
}

function wrapExecutor(executor) {
  return {
    async queryOne(sql, args = []) {
      const res = await executor.execute({ sql, args });
      return res.rows[0] || null;
    },
    async queryAll(sql, args = []) {
      const res = await executor.execute({ sql, args });
      return res.rows;
    },
    async execute(sql, args = []) {
      return executor.execute({ sql, args });
    },
  };
}

async function queryOne(sql, args = []) {
  return wrapExecutor(getClient()).queryOne(sql, args);
}

async function queryAll(sql, args = []) {
  return wrapExecutor(getClient()).queryAll(sql, args);
}

async function execute(sql, args = []) {
  return wrapExecutor(getClient()).execute(sql, args);
}

async function withTransaction(fn) {
  const client = getClient();
  const tx = await client.transaction('write');
  try {
    const result = await fn(wrapExecutor(tx));
    await tx.commit();
    return result;
  } catch (err) {
    try {
      await tx.rollback();
    } catch {
      // ignore rollback errors
    }
    throw err;
  } finally {
    try {
      tx.close();
    } catch {
      // ignore close errors
    }
  }
}

async function checkDatabaseHealth() {
  const row = await queryOne('SELECT 1 AS ok');
  return Number(row?.ok) === 1;
}

function getDatabaseMode() {
  const url = env.resolveLibsqlUrl();
  if (url.startsWith('libsql://') || url.startsWith('https://')) {
    return 'turso';
  }
  if (url === ':memory:') {
    return 'sqlite-memory';
  }
  return 'sqlite-local';
}

module.exports = {
  getClient,
  ensureSchema,
  resetDbConnection,
  queryOne,
  queryAll,
  execute,
  withTransaction,
  checkDatabaseHealth,
  getDatabaseMode,
};
