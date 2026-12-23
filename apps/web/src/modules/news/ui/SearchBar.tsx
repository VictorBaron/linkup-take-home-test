import { zodResolver } from '@hookform/resolvers/zod';
import { searchNewsQuerySchema } from '@repo/contracts';
import { useId } from 'react';
import { useForm } from 'react-hook-form';
import { Button } from '@/shared/ui/Button';

const searchFormSchema = searchNewsQuerySchema.pick({ q: true });

interface SearchBarProps {
  query: string;
  onSearch: (query: string) => void;
}

export function SearchBar({ query, onSearch }: SearchBarProps) {
  const fieldId = useId();
  const errorId = useId();
  const { register, handleSubmit, formState } = useForm({
    resolver: zodResolver(searchFormSchema),
    values: { q: query },
  });
  const error = formState.errors.q?.message;

  return (
    <search>
      <form noValidate onSubmit={handleSubmit(({ q }) => onSearch(q))}>
        <label htmlFor={fieldId} className="sr-only">
          Search the news
        </label>
        <div className="flex gap-2 border border-line bg-surface p-2 shadow-ink/5 shadow-lg focus-within:border-ink">
          <input
            id={fieldId}
            type="search"
            enterKeyHint="search"
            autoComplete="off"
            placeholder="A topic, a person, a company…"
            aria-invalid={Boolean(error)}
            aria-describedby={error ? errorId : undefined}
            className="min-w-0 flex-1 px-3 text-base outline-none placeholder:text-muted sm:text-lg"
            {...register('q')}
          />
          <Button type="submit">Search</Button>
        </div>
        {error && (
          <p id={errorId} className="mt-2 text-alert text-sm">
            {error}
          </p>
        )}
      </form>
    </search>
  );
}
