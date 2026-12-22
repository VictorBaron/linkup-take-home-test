import { Injectable } from '@nestjs/common';
import type { Task } from '../domain/task';
import { TaskNotFoundError } from '../domain/task.errors';
import { TaskRepository } from '../domain/task.repository';

interface CompleteTaskCommand {
  id: string;
}

@Injectable()
export class CompleteTask {
  constructor(private readonly tasks: TaskRepository) {}

  async execute({ id }: CompleteTaskCommand): Promise<Task> {
    const task = await this.tasks.findById(id);
    if (!task) throw new TaskNotFoundError();

    task.complete();
    await this.tasks.save(task);
    return task;
  }
}
