import type { IndexStatusDto, Language } from '@repo/contracts';
import { keepPreviousData, useInfiniteQuery, useQuery } from '@tanstack/react-query';
import type { SearchParams } from '../model/search-params';
import { fetchIndexStatus, fetchSources, fetchTopStories, searchNews } from './news.api';

const FILLING_POLL_MS = 2_000;
const IDLE_POLL_MS = 60_000;
const SEARCH_FRESH_MS = 60_000;
const FIRST_PAGE = '';

const pollInterval = (status: IndexStatusDto | undefined): number =>
  status && (status.isCollecting || status.articleCount === 0) ? FILLING_POLL_MS : IDLE_POLL_MS;

export const useIndexStatus = () =>
  useQuery({
    queryKey: ['index-status'],
    queryFn: fetchIndexStatus,
    refetchInterval: ({ state }) => pollInterval(state.data),
  });

export const useSources = (language: Language) =>
  useQuery({ queryKey: ['sources', language], queryFn: () => fetchSources(language), staleTime: Infinity });

interface TopStoriesOptions {
  language: Language;
  isReady: boolean;
  lastCollectedAt: string | null;
}

/** Stories only change with a collection, so its date is part of their key: a new one loads them again. */
export const useTopStories = ({ language, isReady, lastCollectedAt }: TopStoriesOptions) =>
  useQuery({
    queryKey: ['top-stories', language, lastCollectedAt],
    queryFn: () => fetchTopStories(language),
    enabled: isReady,
    placeholderData: keepPreviousData,
  });

interface SearchNewsOptions {
  params: SearchParams;
  isIndexEmpty: boolean;
}

export const useSearchNews = ({ params, isIndexEmpty }: SearchNewsOptions) =>
  useInfiniteQuery({
    queryKey: ['search', params] as const,
    queryFn: ({ pageParam }) => searchNews({ params, cursor: pageParam }),
    initialPageParam: FIRST_PAGE,
    getNextPageParam: ({ nextCursor }) => nextCursor,
    enabled: !isIndexEmpty,
    // An empty answer is never kept: it may come from an index that was still filling.
    staleTime: ({ state }) => (state.data?.pages[0]?.total ? SEARCH_FRESH_MS : 0),
    refetchOnWindowFocus: false,
    // Refining a search keeps the current results on screen until the new ones arrive.
    placeholderData: (previous, previousQuery) => (previousQuery?.queryKey[1].q === params.q ? previous : undefined),
  });
