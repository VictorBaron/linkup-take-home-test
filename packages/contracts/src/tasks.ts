import { z } from 'zod';

const TITLE_MAX_LENGTH = 200;

export const taskStatusSchema = z.enum(['open', 'completed']);

export const taskSchema = z.object({
  id: z.uuid(),
  title: z.string(),
  status: taskStatusSchema,
  createdAt: z.iso.datetime(),
  completedAt: z.iso.datetime().nullable(),
});

export const taskListSchema = z.array(taskSchema);

export const createTaskSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, 'Title is required')
    .max(TITLE_MAX_LENGTH, `Title must be at most ${TITLE_MAX_LENGTH} characters`),
});

export const listTasksQuerySchema = z.object({
  status: taskStatusSchema.optional(),
});

export type TaskStatus = z.infer<typeof taskStatusSchema>;
export type TaskDto = z.infer<typeof taskSchema>;
export type CreateTaskInput = z.infer<typeof createTaskSchema>;
export type ListTasksQuery = z.infer<typeof listTasksQuerySchema>;
