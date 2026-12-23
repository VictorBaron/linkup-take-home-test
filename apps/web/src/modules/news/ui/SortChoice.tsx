import type { SearchSort } from '@repo/contracts';
import { useId } from 'react';

const SORTS: { value: SearchSort; label: string }[] = [
  { value: 'relevance', label: 'Relevance' },
  { value: 'latest', label: 'Latest' },
];

interface SortChoiceProps {
  value: SearchSort;
  onChange: (sort: SearchSort) => void;
}

export function SortChoice({ value, onChange }: SortChoiceProps) {
  const name = useId();
  return (
    <fieldset>
      <legend className="mb-1 font-mono text-muted text-xs leading-4">Sort by</legend>
      <div className="flex border border-line bg-surface">
        {SORTS.map((sort) => (
          <label
            key={sort.value}
            className="flex min-h-11 flex-1 cursor-pointer items-center gap-2.5 px-4 text-sm not-first:border-line not-first:border-l hover:bg-paper"
          >
            <input
              type="radio"
              name={name}
              value={sort.value}
              checked={value === sort.value}
              onChange={() => onChange(sort.value)}
              className="size-2.5 cursor-pointer appearance-none border border-muted checked:border-sage checked:bg-sage"
            />
            {sort.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
