import { useId } from 'react';

export interface FilterOption<Value extends string> {
  value: Value;
  label: string;
}

interface FilterSelectProps<Value extends string> {
  label: string;
  allLabel: string;
  options: FilterOption<Value>[];
  value: Value | undefined;
  isDisabled?: boolean;
  onChange: (value: Value | undefined) => void;
}

export function FilterSelect<Value extends string>({
  label,
  allLabel,
  options,
  value,
  isDisabled = false,
  onChange,
}: FilterSelectProps<Value>) {
  const id = useId();
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <label htmlFor={id} className="font-mono text-muted text-xs">
        {label}
      </label>
      <select
        id={id}
        value={value ?? ''}
        disabled={isDisabled}
        className="select-arrow min-h-11 w-full cursor-pointer appearance-none border border-line bg-surface pr-9 pl-3 text-base hover:border-ink disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm"
        onChange={(event) => onChange(options.find((option) => option.value === event.target.value)?.value)}
      >
        <option value="">{allLabel}</option>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  );
}
