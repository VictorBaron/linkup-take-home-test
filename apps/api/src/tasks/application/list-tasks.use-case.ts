import { Injectable } from '@nestjs/common';
import type { Task } from '../domain/task';
import { type TaskFilter, TaskRepository } from '../domain/task.repository';

@Injectable()
export class ListTasks {
  constructor(private readonly tasks: TaskRepository) {}

  execute(filter: TaskFilter): Promise<Task[]> {
    return this.tasks.findAll(filter);
  }
}
