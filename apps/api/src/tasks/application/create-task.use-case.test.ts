import { beforeEach, describe, expect, it } from 'vitest';
import { InMemoryTaskRepository } from '../infrastructure/persistence/in-memory-task.repository';
import { CreateTask } from './create-task.use-case';

describe('CreateTask', () => {
  let repository: InMemoryTaskRepository;
  let createTask: CreateTask;

  beforeEach(() => {
    repository = new InMemoryTaskRepository();
    createTask = new CreateTask(repository);
  });

  it('should save an open task with the given title', async () => {
    const task = await createTask.execute({ title: 'Read the brief' });

    const saved = await repository.findById(task.toSnapshot().id);
    expect(saved?.toSnapshot()).toEqual({
      id: expect.any(String),
      title: 'Read the brief',
      createdAt: expect.any(Date),
      completedAt: null,
    });
  });

  it('should give each task its own id', async () => {
    const first = await createTask.execute({ title: 'Same title' });
    const second = await createTask.execute({ title: 'Same title' });

    expect(first.toSnapshot().id).not.toBe(second.toSnapshot().id);
  });
});
