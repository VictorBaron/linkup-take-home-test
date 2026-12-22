import { zodResolver } from '@hookform/resolvers/zod';
import { type CreateTaskInput, createTaskSchema } from '@repo/contracts';
import { useForm } from 'react-hook-form';
import { Button } from '@/shared/ui/Button';

interface CreateTaskFormProps {
  onSubmit: (input: CreateTaskInput) => Promise<unknown>;
}

export function CreateTaskForm({ onSubmit }: CreateTaskFormProps) {
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<CreateTaskInput>({ resolver: zodResolver(createTaskSchema), defaultValues: { title: '' } });

  const submit = handleSubmit(async (input) => {
    try {
      await onSubmit(input);
      reset();
    } catch (error) {
      setError('root', { message: error instanceof Error ? error.message : 'Could not add the task' });
    }
  });
  const errorMessage = errors.title?.message ?? errors.root?.message;

  return (
    <form onSubmit={submit} noValidate>
      <label htmlFor="title" className="mb-1 block text-sm font-medium text-slate-700">
        New task
      </label>
      <div className="flex gap-2">
        <input
          id="title"
          autoComplete="off"
          aria-invalid={Boolean(errorMessage)}
          aria-describedby={errorMessage ? 'title-error' : undefined}
          className="min-w-0 flex-1 rounded-md border border-slate-300 bg-white px-3 py-2 text-sm focus-visible:outline-2 focus-visible:outline-slate-900"
          {...register('title')}
        />
        <Button type="submit" disabled={isSubmitting}>
          Add
        </Button>
      </div>
      {errorMessage && (
        <p id="title-error" role="alert" className="mt-1 text-sm text-red-700">
          {errorMessage}
        </p>
      )}
    </form>
  );
}
