import { randomUUID } from 'node:crypto';
import { TaskAlreadyCompletedError } from './task.errors';

export interface TaskSnapshot {
  id: string;
  title: string;
  createdAt: Date;
  completedAt: Date | null;
}

export class Task {
  private constructor(private readonly state: TaskSnapshot) {}

  static create({ title }: Pick<TaskSnapshot, 'title'>): Task {
    return new Task({ id: randomUUID(), title, createdAt: new Date(), completedAt: null });
  }

  static fromSnapshot(snapshot: TaskSnapshot): Task {
    return new Task({ ...snapshot });
  }

  complete(): void {
    if (this.state.completedAt) throw new TaskAlreadyCompletedError();
    this.state.completedAt = new Date();
  }

  toSnapshot(): TaskSnapshot {
    return { ...this.state };
  }
}
