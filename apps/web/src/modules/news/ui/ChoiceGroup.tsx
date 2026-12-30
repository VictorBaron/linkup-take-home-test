import { useId } from 'react';

export interface Choice<Value extends string> {
  value: Value;
  label: string;
}

const LAYOUTS = {
  stacked: { fieldset: '', legend: 'mb-1 leading-4', choice: 'min-h-11 px-4' },
  inline: { fieldset: 'flex items-center gap-3', legend: 'float-left', choice: 'min-h-9 px-3' },
} as const;

interface ChoiceGroupProps<Value extends string> {
  legend: string;
  choices: Choice<Value>[];
  value: Value;
  layout?: keyof typeof LAYOUTS;
  onChange: (value: Value) => void;
}

export function ChoiceGroup<Value extends string>({
  legend,
  choices,
  value,
  layout = 'stacked',
  onChange,
}: ChoiceGroupProps<Value>) {
  const name = useId();
  const styles = LAYOUTS[layout];
  return (
    <fieldset className={styles.fieldset}>
      <legend className={`font-mono text-muted text-xs ${styles.legend}`}>{legend}</legend>
      <div className="flex border border-line bg-surface">
        {choices.map((choice) => (
          <label
            key={choice.value}
            className={`flex flex-1 cursor-pointer items-center gap-2.5 text-sm not-first:border-line not-first:border-l hover:bg-paper ${styles.choice}`}
          >
            <input
              type="radio"
              name={name}
              value={choice.value}
              checked={value === choice.value}
              onChange={() => onChange(choice.value)}
              className="size-2.5 cursor-pointer appearance-none border border-muted checked:border-sage checked:bg-sage"
            />
            {choice.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
