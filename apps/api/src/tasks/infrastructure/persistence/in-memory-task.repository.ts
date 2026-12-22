import { Task, type TaskSnapshot } from '../../domain/task';
import type { TaskFilter, TaskRepository } from '../../domain/task.repository';

export class InMemoryTaskRepository implements TaskRepository {
  private readonly snapshots = new Map<string, TaskSnapshot>();

  async save(task: Task): Promise<void> {
    const snapshot = task.toSnapshot();
    this.snapshots.set(snapshot.id, snapshot);
  }

  async findById(id: string): Promise<Task | null> {
    const snapshot = this.snapshots.get(id);
    return snapshot ? Task.fromSnapshot(snapshot) : null;
  }

  async findAll({ status }: TaskFilter): Promise<Task[]> {
    return [...this.snapshots.values()]
      .filter(({ completedAt }) => !status || (status === 'completed') === Boolean(completedAt))
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
      .map(Task.fromSnapshot);
  }
}
