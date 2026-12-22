import type { TaskDto } from '@repo/contracts';
import type { Task } from '../../domain/task';

export const toTaskDto = (task: Task): TaskDto => {
  const { id, title, createdAt, completedAt } = task.toSnapshot();
  return {
    id,
    title,
    status: completedAt ? 'completed' : 'open',
    createdAt: createdAt.toISOString(),
    completedAt: completedAt?.toISOString() ?? null,
  };
};
