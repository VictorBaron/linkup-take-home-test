import { Injectable } from '@nestjs/common';
import { Task } from '../domain/task';
import { TaskRepository } from '../domain/task.repository';

interface CreateTaskCommand {
  title: string;
}

@Injectable()
export class CreateTask {
  constructor(private readonly tasks: TaskRepository) {}

  async execute({ title }: CreateTaskCommand): Promise<Task> {
    const task = Task.create({ title });
    await this.tasks.save(task);
    return task;
  }
}
