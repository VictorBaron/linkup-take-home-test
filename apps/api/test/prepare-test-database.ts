import { execFileSync } from 'node:child_process';
import { PrismaService } from '../src/shared/prisma/prisma.service';
import { developmentDatabaseUrl, testDatabaseUrl } from './database-urls';

const createDatabaseIfMissing = async (name: string): Promise<void> => {
  const prisma = new PrismaService({ databaseUrl: developmentDatabaseUrl() });
  try {
    const existing = await prisma.$queryRaw<unknown[]>`SELECT 1 FROM pg_database WHERE datname = ${name}`;
    if (existing.length === 0) await prisma.$executeRawUnsafe(`CREATE DATABASE "${name}"`);
  } finally {
    await prisma.$disconnect();
  }
};

export default async function prepareTestDatabase(): Promise<void> {
  const databaseUrl = testDatabaseUrl();
  await createDatabaseIfMissing(new URL(databaseUrl).pathname.slice(1));
  execFileSync('pnpm', ['exec', 'prisma', 'migrate', 'deploy'], {
    env: { ...process.env, DATABASE_URL: databaseUrl },
    stdio: ['ignore', 'ignore', 'inherit'],
  });
}
