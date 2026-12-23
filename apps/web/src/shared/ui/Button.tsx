import type { ComponentProps } from 'react';

const VARIANTS = {
  primary: 'border-sage bg-sage hover:border-ink before:size-1.5 before:bg-ink',
  secondary: 'border-line bg-surface hover:border-ink',
} as const;

interface ButtonProps extends Omit<ComponentProps<'button'>, 'className'> {
  variant?: keyof typeof VARIANTS;
}

export function Button({ variant = 'primary', type = 'button', ...props }: ButtonProps) {
  return (
    <button
      type={type}
      className={`inline-flex min-h-11 shrink-0 cursor-pointer items-center justify-center gap-2.5 border px-5 font-medium text-ink text-sm transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${VARIANTS[variant]}`}
      {...props}
    />
  );
}
