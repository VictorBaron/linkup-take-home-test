import type { SearchNewsResponse } from '@repo/contracts';
import { ErrorNotice } from '@/shared/ui/ErrorNotice';
import { useIndexStatus, useSearchNews } from '../api/news.queries';
import type { SearchParams } from '../model/search-params';
import { ArticleList } from '../ui/ArticleList';
import { Highlights } from '../ui/Highlights';
import { NothingFound } from '../ui/NothingFound';
import { SearchSkeleton } from '../ui/SearchSkeleton';

const listTitle = ({ matchMode, highlights }: SearchNewsResponse): string => {
  if (matchMode === 'any') return 'Other news you might be interested in';
  return highlights ? 'More results' : 'Results';
};

const countArticles = (total: number): string =>
  `${total.toLocaleString('en')} ${total === 1 ? 'article' : 'articles'}`;

export function SearchResultsWidget({ params }: { params: SearchParams }) {
  const indexStatus = useIndexStatus();
  const isIndexEmpty = indexStatus.data?.articleCount === 0;
  const search = useSearchNews({ params, isIndexEmpty });

  if (isIndexEmpty) return <p role="status">Collecting the first articles…</p>;
  if (search.isPending) return <SearchSkeleton />;
  if (search.isError) {
    return <ErrorNotice message="The search failed." isRetrying={search.isFetching} onRetry={() => search.refetch()} />;
  }

  const [firstPage] = search.data.pages;
  if (!firstPage?.total) return <NothingFound query={params.q} status={indexStatus.data} />;

  return (
    <div className="flex flex-col gap-8">
      <p className="font-mono text-muted text-xs">{countArticles(firstPage.total)}</p>
      {firstPage.matchMode === 'any' && <p>No article has all your words.</p>}
      {firstPage.highlights && <Highlights {...firstPage.highlights} />}
      <ArticleList title={listTitle(firstPage)} articles={search.data.pages.flatMap(({ articles }) => articles)} />
    </div>
  );
}
