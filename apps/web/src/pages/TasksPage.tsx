import { TasksWidget } from '@/modules/tasks/widgets/TasksWidget';

export function TasksPage() {
  return (
    <main className="mx-auto max-w-2xl px-4 py-12">
      <h1 className="mb-8 text-2xl font-semibold">Tasks</h1>
      <TasksWidget />
    </main>
  );
}
