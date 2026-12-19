const path = require('node:path');
const { defineConfig, devices } = require('../frontend/node_modules/@playwright/test');

const rootDir = path.resolve(__dirname, '..');

module.exports = defineConfig({
  testDir: '.',
  fullyParallel: false,
  workers: 1,
  reporter: [['list'], ['html', { outputFolder: 'playwright-report', open: 'never' }]],
  use: {
    baseURL: 'http://127.0.0.1:3000',
    ...devices['Desktop Chrome'],
    screenshot: 'only-on-failure',
    headless: true,
  },
  webServer: [
    {
      command: 'node server.js',
      cwd: path.join(rootDir, 'backend'),
      port: 4001,
      reuseExistingServer: false,
      env: {
        ...process.env,
        NODE_ENV: 'test',
        PORT: '4001',
        DB_PATH: path.join(rootDir, 'backend/database/caa_e2e_test.db'),
        TURSO_DATABASE_URL: '',
        TURSO_AUTH_TOKEN: '',
        JWT_SECRET: 'caa-e2e-test-secret-key-2026',
      },
    },
    {
      command: 'npm.cmd run dev -- --host 127.0.0.1 --port 3000',
      cwd: path.join(rootDir, 'frontend'),
      port: 3000,
      reuseExistingServer: false,
      env: {
        ...process.env,
        VITE_API_PROXY: 'http://127.0.0.1:4001',
      },
    },
  ],
});
