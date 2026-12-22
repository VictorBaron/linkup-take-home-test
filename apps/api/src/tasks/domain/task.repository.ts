import type { Task } from './task';

export interface TaskFilter {
  status?: 'open' | 'completed';
}

export abstract class TaskRepository {
  abstract save(task: Task): Promise<void>;
  abstract findById(id: string): Promise<Task | null>;
  abstract findAll(filter: TaskFilter): Promise<Task[]>;
}
