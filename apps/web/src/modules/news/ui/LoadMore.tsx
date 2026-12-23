import { Button } from '@/shared/ui/Button';
import { ErrorNotice } from '@/shared/ui/ErrorNotice';

interface LoadMoreProps {
  hasFailed: boolean;
  isLoading: boolean;
  onLoadMore: () => void;
}

export function LoadMore({ hasFailed, isLoading, onLoadMore }: LoadMoreProps) {
  if (hasFailed) {
    return <ErrorNotice message="More articles could not be loaded." isRetrying={isLoading} onRetry={onLoadMore} />;
  }
  return (
    <div className="flex justify-center">
      <Button variant="secondary" disabled={isLoading} onClick={onLoadMore}>
        {isLoading ? 'Loading…' : 'Load more'}
      </Button>
    </div>
  );
}
