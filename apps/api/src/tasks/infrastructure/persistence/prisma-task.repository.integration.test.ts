import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { testDatabaseUrl } from '../../../../test/database-urls';
import { PrismaService } from '../../../shared/prisma/prisma.service';
import { aTask } from '../../task.fixture';
import { PrismaTaskRepository } from './prisma-task.repository';

describe('PrismaTaskRepository', () => {
  const prisma = new PrismaService({ databaseUrl: testDatabaseUrl() });
  const repository = new PrismaTaskRepository(prisma);

  beforeEach(async () => {
    await prisma.task.deleteMany();
  });

  afterAll(() => prisma.$disconnect());

  it('should return the task as it was saved', async () => {
    const task = aTask({ completedAt: new Date('2026-01-02T10:00:00.000Z') });

    await repository.save(task);

    const saved = await repository.findById(task.toSnapshot().id);
    expect(saved?.toSnapshot()).toEqual(task.toSnapshot());
  });

  it('should update the task when it is saved again', async () => {
    const task = aTask();
    await repository.save(task);

    task.complete();
    await repository.save(task);

    expect((await repository.findAll({})).map((saved) => saved.toSnapshot())).toEqual([task.toSnapshot()]);
  });

  it('should list the newest tasks first and filter by status', async () => {
    const older = aTask({ title: 'Older' });
    const newer = aTask({
      id: '00000000-0000-4000-8000-000000000000',
      title: 'Newer',
      createdAt: new Date('2026-01-03T10:00:00.000Z'),
      completedAt: new Date('2026-01-04T10:00:00.000Z'),
    });
    await repository.save(older);
    await repository.save(newer);

    const titles = async (status?: 'open' | 'completed') =>
      (await repository.findAll({ status })).map((task) => task.toSnapshot().title);

    expect(await titles()).toEqual(['Newer', 'Older']);
    expect(await titles('open')).toEqual(['Older']);
    expect(await titles('completed')).toEqual(['Newer']);
  });

  it('should return null when the task does not exist', async () => {
    expect(await repository.findById('00000000-0000-4000-8000-000000000000')).toBeNull();
  });
});
