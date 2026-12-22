import { type INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { AppModule } from '../../../app.module';
import { configureApp } from '../../../configure-app';
import { PrismaService } from '../../../shared/prisma/prisma.service';
import { TaskRepository } from '../../domain/task.repository';
import { aTask } from '../../task.fixture';
import { InMemoryTaskRepository } from '../persistence/in-memory-task.repository';

const UNKNOWN_ID = '00000000-0000-4000-8000-000000000000';

describe('Tasks API', () => {
  let app: INestApplication;
  let repository: InMemoryTaskRepository;

  beforeEach(async () => {
    repository = new InMemoryTaskRepository();
    const module = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(PrismaService)
      .useValue({})
      .overrideProvider(TaskRepository)
      .useValue(repository)
      .compile();
    app = configureApp(module.createNestApplication({ logger: false }));
    await app.init();
  });

  afterEach(() => app.close());

  it('should create a task then list it', async () => {
    const created = await request(app.getHttpServer()).post('/v1/tasks').send({ title: '  Read the brief  ' });
    const listed = await request(app.getHttpServer()).get('/v1/tasks');

    expect(created.status).toBe(201);
    expect(created.body).toMatchObject({ title: 'Read the brief', status: 'open', completedAt: null });
    expect(listed.body).toEqual([created.body]);
  });

  it('should list only the tasks matching the status filter', async () => {
    await repository.save(aTask());
    await repository.save(aTask({ id: UNKNOWN_ID, title: 'Done', completedAt: new Date() }));

    const response = await request(app.getHttpServer()).get('/v1/tasks?status=completed');

    expect(response.body).toMatchObject([{ title: 'Done', status: 'completed' }]);
  });

  it('should complete a task', async () => {
    await repository.save(aTask());

    const response = await request(app.getHttpServer()).post(`/v1/tasks/${aTask().toSnapshot().id}/complete`);

    expect(response.status).toBe(200);
    expect(response.body.status).toBe('completed');
  });

  it.each([
    { case: 'the title is blank', body: { title: '   ' } },
    { case: 'the title is missing', body: {} },
    { case: 'the title is too long', body: { title: 'a'.repeat(201) } },
  ])('should answer 400 when $case', async ({ body }) => {
    const response = await request(app.getHttpServer()).post('/v1/tasks').send(body);

    expect(response.status).toBe(400);
    expect(response.body).toEqual({ code: 'invalid_request', message: expect.stringContaining('title') });
  });

  it('should answer 400 when the id is not a uuid', async () => {
    const response = await request(app.getHttpServer()).post('/v1/tasks/nope/complete');

    expect(response.status).toBe(400);
  });

  it('should answer 404 when the task does not exist', async () => {
    const response = await request(app.getHttpServer()).post(`/v1/tasks/${UNKNOWN_ID}/complete`);

    expect(response.status).toBe(404);
    expect(response.body).toEqual({ code: 'task_not_found', message: 'Task not found' });
  });

  it('should answer 422 when the task is already completed', async () => {
    await repository.save(aTask({ completedAt: new Date() }));

    const response = await request(app.getHttpServer()).post(`/v1/tasks/${aTask().toSnapshot().id}/complete`);

    expect(response.status).toBe(422);
    expect(response.body.code).toBe('task_already_completed');
  });

  it('should hide internal details when an unexpected error happens', async () => {
    repository.findAll = () => Promise.reject(new Error('connection string leaked'));

    const response = await request(app.getHttpServer()).get('/v1/tasks');

    expect(response.status).toBe(500);
    expect(response.body).toEqual({ code: 'internal_error', message: 'Internal server error' });
  });
});
