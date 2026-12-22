import { Button } from '@/shared/ui/Button';
import { useCompleteTask, useCreateTask, useTasks } from '../api/tasks.queries';
import { CreateTaskForm } from '../ui/CreateTaskForm';
import { TaskList } from '../ui/TaskList';

export function TasksWidget() {
  const createTask = useCreateTask();

  return (
    <div className="space-y-6">
      <CreateTaskForm onSubmit={createTask.mutateAsync} />
      <TaskListSection />
    </div>
  );
}

function TaskListSection() {
  const tasks = useTasks();
  const completeTask = useCompleteTask();

  if (tasks.isPending) return <p role="status">Loading tasks…</p>;
  if (tasks.isError) {
    return (
      <div role="alert" className="flex items-center justify-between gap-4 text-red-700">
        <p>Could not load tasks: {tasks.error.message}</p>
        <Button variant="secondary" onClick={() => tasks.refetch()}>
          Retry
        </Button>
      </div>
    );
  }

  return (
    <>
      {completeTask.isError && (
        <p role="alert" className="text-sm text-red-700">
          Could not complete the task: {completeTask.error.message}
        </p>
      )}
      <TaskList
        tasks={tasks.data}
        pendingTaskId={completeTask.isPending ? completeTask.variables : undefined}
        onComplete={completeTask.mutate}
      />
    </>
  );
}
