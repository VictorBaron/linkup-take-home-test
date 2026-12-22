import { Module } from '@nestjs/common';
import { CompleteTask } from './application/complete-task.use-case';
import { CreateTask } from './application/create-task.use-case';
import { ListTasks } from './application/list-tasks.use-case';
import { TaskRepository } from './domain/task.repository';
import { TasksController } from './infrastructure/http/tasks.controller';
import { PrismaTaskRepository } from './infrastructure/persistence/prisma-task.repository';

@Module({
  controllers: [TasksController],
  providers: [CreateTask, CompleteTask, ListTasks, { provide: TaskRepository, useClass: PrismaTaskRepository }],
})
export class TasksModule {}
