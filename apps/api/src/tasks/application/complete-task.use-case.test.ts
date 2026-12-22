import { beforeEach, describe, expect, it } from 'vitest';
import { TaskAlreadyCompletedError, TaskNotFoundError } from '../domain/task.errors';
import { InMemoryTaskRepository } from '../infrastructure/persistence/in-memory-task.repository';
import { aTask } from '../task.fixture';
import { CompleteTask } from './complete-task.use-case';

describe('CompleteTask', () => {
  let repository: InMemoryTaskRepository;
  let completeTask: CompleteTask;

  beforeEach(() => {
    repository = new InMemoryTaskRepository();
    completeTask = new CompleteTask(repository);
  });

  it('should save the completion date when the task is open', async () => {
    const { id } = aTask().toSnapshot();
    await repository.save(aTask());

    await completeTask.execute({ id });

    const saved = await repository.findById(id);
    expect(saved?.toSnapshot().completedAt).toBeInstanceOf(Date);
  });

  it('should reject and keep the original date when the task is already completed', async () => {
    const completedAt = new Date('2026-01-02T10:00:00.000Z');
    const { id } = aTask().toSnapshot();
    await repository.save(aTask({ completedAt }));

    await expect(completeTask.execute({ id })).rejects.toThrow(TaskAlreadyCompletedError);

    const saved = await repository.findById(id);
    expect(saved?.toSnapshot().completedAt).toEqual(completedAt);
  });

  it('should reject when the task does not exist', async () => {
    await expect(completeTask.execute({ id: 'missing' })).rejects.toThrow(TaskNotFoundError);
  });
});
