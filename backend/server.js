const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const env = require('./config/env');
const { getDb, resetDbConnection } = require('./config/database');
const { ensureSeeded } = require('./config/seed');
const apiRoutes = require('./routes');
const notFound = require('./middleware/notFound');
const errorHandler = require('./middleware/errorHandler');

function createApp() {
  getDb();
  ensureSeeded();

  const app = express();
  const allowedOrigins = env.CORS_ORIGIN.split(',').map((o) => o.trim());

  app.use(helmet());
  app.use(
    cors({
      origin(origin, callback) {
        if (
          !origin ||
          allowedOrigins.includes(origin) ||
          origin.startsWith('http://127.0.0.1:') ||
          origin.startsWith('http://localhost:')
        ) {
          return callback(null, true);
        }
        return callback(new Error('Not allowed by CORS'));
      },
      credentials: true,
    })
  );
  app.use(express.json({ limit: '1mb' }));

  app.use('/api', apiRoutes);
  app.use(notFound);
  app.use(errorHandler);

  return app;
}

const app = createApp();

if (require.main === module) {
  const server = app.listen(env.PORT, '127.0.0.1', () => {
    console.log(`CAA Logistics backend (${env.NODE_ENV}) listening on http://127.0.0.1:${env.PORT}`);
  });

  const shutdown = (signal) => {
    console.log(`\nReceived ${signal}. Closing CAA Logistics backend...`);
    server.close(() => {
      resetDbConnection();
      process.exit(0);
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

module.exports = app;
module.exports.createApp = createApp;
