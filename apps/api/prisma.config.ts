import { defineConfig } from 'prisma/config';
import { loadEnvFile } from './src/shared/config/load-env-file';

loadEnvFile();

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: { path: 'prisma/migrations' },
  datasource: { url: process.env.DATABASE_URL ?? '' },
});
