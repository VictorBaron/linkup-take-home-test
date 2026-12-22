import type { TaskDto } from '@repo/contracts';
import { Button } from '@/shared/ui/Button';

interface TaskListProps {
  tasks: TaskDto[];
  pendingTaskId?: string;
  onComplete: (id: string) => void;
}

export function TaskList({ tasks, pendingTaskId, onComplete }: TaskListProps) {
  if (tasks.length === 0) return <p className="text-sm text-slate-600">No tasks yet. Add your first one above.</p>;

  return (
    <ul className="divide-y divide-slate-200 rounded-md border border-slate-200 bg-white">
      {tasks.map(({ id, title, status }) => (
        <li key={id} className="flex min-h-14 items-center justify-between gap-4 px-4 py-2">
          <span className={`min-w-0 break-words ${status === 'completed' ? 'text-slate-500 line-through' : ''}`}>
            {title}
          </span>
          {status === 'completed' ? (
            <span className="text-sm text-slate-500">Completed</span>
          ) : (
            <Button
              variant="secondary"
              aria-label={`Complete ${title}`}
              disabled={pendingTaskId === id}
              onClick={() => onComplete(id)}
            >
              Complete
            </Button>
          )}
        </li>
      ))}
    </ul>
  );
}
