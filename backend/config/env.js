const path = require('node:path');
const dotenv = require('dotenv');
const { z } = require('zod');

dotenv.config({ path: path.resolve(__dirname, '../.env') });

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(4000),
  DB_PATH: z.string().default('./database/caa_logistics.db'),
  JWT_SECRET: z
    .string()
    .min(16, 'JWT_SECRET must be at least 16 characters')
    .default('caa-logistics-dev-secret-key-change-in-production-2026'),
  JWT_EXPIRES_IN: z.string().default('7d'),
  CORS_ORIGIN: z.string().default('http://127.0.0.1:3000,http://localhost:3000'),
});

const parsed = envSchema.safeParse(process.env);
if (!parsed.success) {
  console.error('Invalid backend environment configuration:', parsed.error.flatten().fieldErrors);
  process.exit(1);
}

const data = parsed.data;
const resolvedDbPath =
  data.DB_PATH === ':memory:'
    ? ':memory:'
    : path.isAbsolute(data.DB_PATH)
      ? data.DB_PATH
      : path.resolve(__dirname, '..', data.DB_PATH);

module.exports = {
  ...data,
  RESOLVED_DB_PATH: resolvedDbPath,
};
