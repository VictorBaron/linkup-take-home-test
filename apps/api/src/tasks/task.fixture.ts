import { Task, type TaskSnapshot } from './domain/task';

export const aTask = (overrides: Partial<TaskSnapshot> = {}): Task =>
  Task.fromSnapshot({
    id: '5f0f1a52-6a39-4b1c-9f0e-0d1c3a1d7a11',
    title: 'Read the brief',
    createdAt: new Date('2026-01-01T10:00:00.000Z'),
    completedAt: null,
    ...overrides,
  });
