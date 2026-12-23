import type { IndexStatusDto } from '@repo/contracts';
import { Button } from '@/shared/ui/Button';

interface NothingFoundProps {
  query: string;
  status: IndexStatusDto | undefined;
  isFiltered: boolean;
  onClearFilters: () => void;
}

export function NothingFound({ query, status, isFiltered, onClearFilters }: NothingFoundProps) {
  return (
    <div className="border border-line bg-surface p-6 sm:p-10">
      <h2 className="wrap-anywhere mb-3 font-serif text-3xl">Nothing found for “{query}”</h2>
      <p className="text-muted">
        {status &&
          `We looked through ${status.articleCount.toLocaleString('en')} articles from ${status.sourceCount} outlets. `}
        {isFiltered ? 'Try fewer words or clear the filters.' : 'Try fewer words, or another spelling.'}
      </p>
      {isFiltered && (
        <div className="mt-6">
          <Button variant="secondary" onClick={onClearFilters}>
            Clear filters
          </Button>
        </div>
      )}
    </div>
  );
}
