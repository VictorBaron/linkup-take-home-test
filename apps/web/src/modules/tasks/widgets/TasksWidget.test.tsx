import type { TaskDto } from '@repo/contracts';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HttpResponse, http } from 'msw';
import { describe, expect, it } from 'vitest';
import { renderWithProviders } from '@/test/render-with-providers';
import { server } from '@/test/server';
import { TasksWidget } from './TasksWidget';

const aTask = (overrides: Partial<TaskDto> = {}): TaskDto => ({
  id: '5f0f1a52-6a39-4b1c-9f0e-0d1c3a1d7a11',
  title: 'Read the brief',
  status: 'open',
  createdAt: '2026-01-01T10:00:00.000Z',
  completedAt: null,
  ...overrides,
});

const givenTasksApi = (initialTasks: TaskDto[]): void => {
  let tasks = initialTasks;
  server.use(
    http.get('*/v1/tasks', () => HttpResponse.json(tasks)),
    http.post('*/v1/tasks', async ({ request }) => {
      const { title } = (await request.json()) as { title: string };
      const created = aTask({ id: '00000000-0000-4000-8000-000000000000', title });
      tasks = [created, ...tasks];
      return HttpResponse.json(created, { status: 201 });
    }),
    http.post('*/v1/tasks/:id/complete', ({ params }) => {
      const completed = aTask({ status: 'completed', completedAt: '2026-01-02T10:00:00.000Z' });
      tasks = tasks.map((task) => (task.id === params.id ? { ...completed, title: task.title } : task));
      return HttpResponse.json(completed);
    }),
  );
};

describe('TasksWidget', () => {
  it('should show a loading state then the tasks', async () => {
    givenTasksApi([aTask()]);

    renderWithProviders(<TasksWidget />);

    expect(screen.getByRole('status')).toHaveTextContent('Loading');
    expect(await screen.findByText('Read the brief')).toBeVisible();
  });

  it('should invite to add a task when there is none', async () => {
    givenTasksApi([]);

    renderWithProviders(<TasksWidget />);

    expect(await screen.findByText(/no tasks yet/i)).toBeVisible();
  });

  it('should let the user retry when loading fails', async () => {
    server.use(
      http.get('*/v1/tasks', () => HttpResponse.json({ code: 'internal_error', message: 'Down' }, { status: 500 })),
    );
    renderWithProviders(<TasksWidget />);
    expect(await screen.findByRole('alert')).toHaveTextContent('Down');

    givenTasksApi([aTask()]);
    await userEvent.click(screen.getByRole('button', { name: 'Retry' }));

    expect(await screen.findByText('Read the brief')).toBeVisible();
  });

  it('should add a task and clear the form', async () => {
    givenTasksApi([]);
    renderWithProviders(<TasksWidget />);

    await userEvent.type(screen.getByLabelText('New task'), 'Write the tests');
    await userEvent.click(screen.getByRole('button', { name: 'Add' }));

    expect(await screen.findByText('Write the tests')).toBeVisible();
    expect(screen.getByLabelText('New task')).toHaveValue('');
  });

  it('should explain why a blank title is refused', async () => {
    givenTasksApi([]);
    renderWithProviders(<TasksWidget />);

    await userEvent.click(screen.getByRole('button', { name: 'Add' }));

    expect(await screen.findByText('Title is required')).toBeVisible();
  });

  it('should keep the typed title and show the error when adding fails', async () => {
    givenTasksApi([]);
    server.use(
      http.post('*/v1/tasks', () =>
        HttpResponse.json({ code: 'internal_error', message: 'Not saved' }, { status: 500 }),
      ),
    );
    renderWithProviders(<TasksWidget />);

    await userEvent.type(screen.getByLabelText('New task'), 'Write the tests');
    await userEvent.click(screen.getByRole('button', { name: 'Add' }));

    expect(await screen.findByText('Not saved')).toBeVisible();
    expect(screen.getByLabelText('New task')).toHaveValue('Write the tests');
  });

  it('should complete a task', async () => {
    givenTasksApi([aTask()]);
    renderWithProviders(<TasksWidget />);

    await userEvent.click(await screen.findByRole('button', { name: 'Complete Read the brief' }));

    const item = await screen.findByRole('listitem');
    expect(await within(item).findByText('Completed')).toBeVisible();
    expect(within(item).queryByRole('button')).not.toBeInTheDocument();
  });
});
