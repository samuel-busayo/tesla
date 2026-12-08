import { defineConfig } from '@prisma/config';
import * as fs from 'fs';
import * as path from 'path';

if (!process.env.DATABASE_URL) {
  const envPath = path.resolve(process.cwd(), '.env');
  if (fs.existsSync(envPath) && typeof process.loadEnvFile === 'function') {
    process.loadEnvFile(envPath);
  }
}

const isGenerateOnly = process.argv.includes('generate');

if (!process.env.DATABASE_URL && !isGenerateOnly) {
  throw new Error('DATABASE_URL environment variable is required for Prisma');
}

export default defineConfig({
  earlyAccess: true,
  datasource: {
    url:
      process.env.DATABASE_URL ||
      'postgresql://postgres:postgres@localhost:5432/prisma_generate',
  },
});
