import { type CreateTaskInput, type ListTasksQuery, type TaskDto, taskListSchema, taskSchema } from '@repo/contracts';
import { request } from '@/shared/api/http-client';

export const fetchTasks = (query: ListTasksQuery = {}): Promise<TaskDto[]> => {
  const search = new URLSearchParams(query).toString();
  return request({ path: search ? `/tasks?${search}` : '/tasks', schema: taskListSchema });
};

export const createTask = (input: CreateTaskInput): Promise<TaskDto> =>
  request({ path: '/tasks', method: 'POST', body: input, schema: taskSchema });

export const completeTask = (id: string): Promise<TaskDto> =>
  request({ path: `/tasks/${id}/complete`, method: 'POST', schema: taskSchema });
