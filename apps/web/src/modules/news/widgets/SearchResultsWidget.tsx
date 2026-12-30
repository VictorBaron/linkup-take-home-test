import type { IndexStatusDto, Language, SearchNewsResponse } from '@repo/contracts';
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

type SearchPages = ReturnType<typeof useSearchNews>;

const listTitle = ({ matchMode, highlights }: SearchNewsResponse): string => {
  if (matchMode === 'any') return 'Other news you might be interested in';
  return highlights ? 'More results' : 'Results';
};

const countArticles = (total: number): string =>
  `${total.toLocaleString('en')} ${total === 1 ? 'article' : 'articles'}`;

const describeProgress = ({ index, results }: { index: IndexStatusDto | undefined; results: SearchPages }): string => {
  if (index?.articleCount === 0) {
    return index.isCollecting
      ? 'Collecting the first articles…'
      : 'No articles collected yet. A new attempt starts every minute.';
  }
  if (results.isPending) return 'Searching…';
  const [firstPage] = results.data?.pages ?? [];
  return firstPage ? countArticles(firstPage.total) : '';
};

const describeMissingWords = (params: SearchParams): string =>
  hasFilters(params) ? 'No article has all your words with these filters.' : 'No article has all your words.';

interface SearchResultsProps {
  params: SearchParams;
  search: SearchPages;
}

export function SearchResultsWidget({ params }: { params: SearchParams }) {
  const indexStatus = useIndexStatus();
  const isIndexEmpty = indexStatus.data?.articleCount === 0;
  const search = useSearchNews({ params, isIndexEmpty });

  return (
    <>
      {/* Always the same element: screen readers only announce changes inside a region they already know. */}
      <p role="status" className="not-empty:mb-6 font-mono text-muted text-xs">
        {describeProgress({ index: indexStatus.data, results: search })}
      </p>
      {!isIndexEmpty && <SearchResults params={params} search={search} />}
    </>
  );
}

function SearchResults({ params, search }: SearchResultsProps) {
  const refineSearch = useRefineSearch();
  const changeLanguage = (language: Language) => refineSearch(withLanguage({ params, language }));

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
      {firstPage.matchMode === 'any' && (
        <div className="flex flex-wrap items-center justify-between gap-4">
          <p>{describeMissingWords(params)}</p>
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
