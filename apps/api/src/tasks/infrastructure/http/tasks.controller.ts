import { Body, Controller, Get, HttpCode, HttpStatus, Param, Post, Query } from '@nestjs/common';
import {
  type CreateTaskInput,
  createTaskSchema,
  type ListTasksQuery,
  listTasksQuerySchema,
  type TaskDto,
  taskSchema,
} from '@repo/contracts';
import { CompleteTask } from '../../application/complete-task.use-case';
import { CreateTask } from '../../application/create-task.use-case';
import { ListTasks } from '../../application/list-tasks.use-case';
import { toTaskDto } from './task.presenter';

@Controller('tasks')
export class TasksController {
  constructor(
    private readonly createTask: CreateTask,
    private readonly completeTask: CompleteTask,
    private readonly listTasks: ListTasks,
  ) {}

  @Get()
  async list(@Query({ schema: listTasksQuerySchema }) query: ListTasksQuery): Promise<TaskDto[]> {
    const tasks = await this.listTasks.execute(query);
    return tasks.map(toTaskDto);
  }

  @Post()
  async create(@Body({ schema: createTaskSchema }) input: CreateTaskInput): Promise<TaskDto> {
    return toTaskDto(await this.createTask.execute(input));
  }

  @Post(':id/complete')
  @HttpCode(HttpStatus.OK)
  async complete(@Param('id', { schema: taskSchema.shape.id }) id: string): Promise<TaskDto> {
    return toTaskDto(await this.completeTask.execute({ id }));
  }
}
