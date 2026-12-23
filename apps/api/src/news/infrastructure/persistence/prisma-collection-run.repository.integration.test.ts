import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { testDatabaseUrl } from '../../../../test/database-urls';
import { PrismaService } from '../../../shared/prisma/prisma.service';
import { CollectionRun } from '../../domain/collection-run';
import { PrismaCollectionRunRepository } from './prisma-collection-run.repository';

describe('PrismaCollectionRunRepository', () => {
  const prisma = new PrismaService({ databaseUrl: testDatabaseUrl() });
  const repository = new PrismaCollectionRunRepository(prisma);

  beforeEach(async () => {
    await prisma.collectionRun.deleteMany();
  });

  afterAll(() => prisma.$disconnect());

  it('should return null when nothing was collected', async () => {
    expect(await repository.findLatest()).toBeNull();
  });

  it('should return the run that finished last', async () => {
    const runFinishedAt = (date: string) =>
      CollectionRun.finish({ startedAt: new Date(date), finishedAt: new Date(date), failedFeedCount: 2 });
    const latest = runFinishedAt('2026-01-02T10:00:00.000Z');
    await repository.save(latest);
    await repository.save(runFinishedAt('2026-01-01T10:00:00.000Z'));

    expect((await repository.findLatest())?.toSnapshot()).toEqual(latest.toSnapshot());
  });
});
