import type { IndexStatusDto } from '@repo/contracts';

interface NothingFoundProps {
  query: string;
  status: IndexStatusDto | undefined;
}

export function NothingFound({ query, status }: NothingFoundProps) {
  return (
    <div className="border border-line bg-surface p-6 sm:p-10">
      <h2 className="wrap-anywhere mb-3 font-serif text-3xl">Nothing found for “{query}”</h2>
      <p className="text-muted">
        {status &&
          `We looked through ${status.articleCount.toLocaleString('en')} articles from ${status.sourceCount} outlets. `}
        Try fewer words, or another spelling.
      </p>
    </div>
  );
}
