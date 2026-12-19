const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const env = require('./config/env');
const { ensureSchema, resetDbConnection } = require('./config/database');
const { ensureSeeded } = require('./config/seed');
const apiRoutes = require('./routes');
const notFound = require('./middleware/notFound');
const errorHandler = require('./middleware/errorHandler');

let readyPromise = null;

async function ensureReady() {
  if (!readyPromise) {
    readyPromise = (async () => {
      await ensureSchema();
      await ensureSeeded();
    })().catch((err) => {
      readyPromise = null;
      throw err;
    });
  }
  return readyPromise;
}

function resetReadyState() {
  readyPromise = null;
}

function buildAllowedOrigins() {
  const list = env.CORS_ORIGIN.split(',')
    .map((o) => o.trim().replace(/\/+$/, ''))
    .filter(Boolean);

  if (env.FRONTEND_URL) {
    list.push(env.FRONTEND_URL.trim().replace(/\/+$/, ''));
  }

  return new Set(list);
}

function createApp() {
  const app = express();
  const allowedOrigins = buildAllowedOrigins();

  app.use(helmet());
  app.use(
    cors({
      origin(origin, callback) {
        if (!origin) {
          return callback(null, true);
        }
        const normalizedOrigin = origin.replace(/\/+$/, '');
        if (
          allowedOrigins.has(normalizedOrigin) ||
          normalizedOrigin.startsWith('http://127.0.0.1:') ||
          normalizedOrigin.startsWith('http://localhost:')
        ) {
          return callback(null, true);
        }
        return callback(new Error('Not allowed by CORS'));
      },
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization'],
      credentials: true,
    })
  );
  app.use(express.json({ limit: '1mb' }));

  app.get('/', (req, res) => {
    res.status(200).json({
      success: true,
      message: 'CAA Logistics Backend API is running. Visit /api/health to verify database status.',
    });
  });

  app.use('/api', async (req, res, next) => {
    await ensureReady();
    next();
  });

  app.use('/api', apiRoutes);
  app.use(notFound);
  app.use(errorHandler);

  return app;
}

const app = createApp();

if (require.main === module) {
  ensureReady()
    .then(() => {
      const server = app.listen(env.PORT, '127.0.0.1', () => {
        console.log(
          `CAA Logistics backend (${env.NODE_ENV}) listening on http://127.0.0.1:${env.PORT}`
        );
      });

      const shutdown = async (signal) => {
        console.log(`\nReceived ${signal}. Closing CAA Logistics backend...`);
        server.close(async () => {
          await resetDbConnection();
          process.exit(0);
        });
      };

      process.on('SIGINT', () => void shutdown('SIGINT'));
      process.on('SIGTERM', () => void shutdown('SIGTERM'));
    })
    .catch((err) => {
      console.error('Failed to initialize CAA Logistics backend:', err);
      process.exit(1);
    });
}

module.exports = app;
module.exports.createApp = createApp;
module.exports.ensureReady = ensureReady;
module.exports.resetReadyState = resetReadyState;
