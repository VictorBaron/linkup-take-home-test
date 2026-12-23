import { Button } from './Button';

interface ErrorNoticeProps {
  message: string;
  isRetrying: boolean;
  onRetry: () => void;
}

export function ErrorNotice({ message, isRetrying, onRetry }: ErrorNoticeProps) {
  return (
    <div
      role="alert"
      className="flex flex-wrap items-center justify-between gap-4 border border-line border-l-4 border-l-alert bg-surface p-5"
    >
      <p>{message}</p>
      <Button variant="secondary" disabled={isRetrying} onClick={onRetry}>
        Retry
      </Button>
    </div>
  );
}
