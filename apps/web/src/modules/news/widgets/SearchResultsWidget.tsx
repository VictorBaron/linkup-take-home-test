import type { Language, SearchNewsResponse } from '@repo/contracts';
import { ErrorNotice } from '@/shared/ui/ErrorNotice';
import { useIndexStatus, useSearchNews } from '../api/news.queries';
import { hasFilters, type SearchParams, withLanguage, withoutFilters } from '../model/search-params';
import { ArticleList } from '../ui/ArticleList';
import { Highlights } from '../ui/Highlights';
import { LoadMore } from '../ui/LoadMore';
import { NothingFound } from '../ui/NothingFound';
import { OtherLanguageButton } from '../ui/OtherLanguageButton';
import { SearchSkeleton } from '../ui/SearchSkeleton';
import { useRefineSearch } from './use-refine-search';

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
  const refineSearch = useRefineSearch();
  const changeLanguage = (language: Language) => refineSearch(withLanguage({ params, language }));

  if (isIndexEmpty) return <p role="status">Collecting the first articles…</p>;
  if (search.isPending) return <SearchSkeleton />;
  if (search.isLoadingError) {
    return <ErrorNotice message="The search failed." isRetrying={search.isFetching} onRetry={() => search.refetch()} />;
  }

  const [firstPage] = search.data.pages;
  if (!firstPage?.total) {
    return (
      <NothingFound
        query={params.q}
        language={params.language}
        isFiltered={hasFilters(params)}
        onClearFilters={() => refineSearch(withoutFilters(params))}
        onLanguageChange={changeLanguage}
      />
    );
  }

  return (
    <div aria-busy={search.isPlaceholderData} className="flex flex-col gap-8 transition-opacity aria-busy:opacity-50">
      <p className="font-mono text-muted text-xs">{countArticles(firstPage.total)}</p>
      {firstPage.matchMode === 'any' && (
        <div className="flex flex-wrap items-center justify-between gap-4">
          <p>No article has all your words.</p>
          <OtherLanguageButton language={params.language} onChange={changeLanguage} />
        </div>
      )}
      {firstPage.highlights && <Highlights {...firstPage.highlights} />}
      <ArticleList title={listTitle(firstPage)} articles={search.data.pages.flatMap(({ articles }) => articles)} />
      {search.hasNextPage && (
        <LoadMore
          hasFailed={search.isFetchNextPageError}
          isLoading={search.isFetching}
          onLoadMore={() => search.fetchNextPage()}
        />
      )}
    </div>
  );
}
