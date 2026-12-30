import {
  type Language,
  languageSchema,
  QUERY_MAX_LENGTH,
  type SearchNewsQuery,
  searchNewsQuerySchema,
  searchPeriodSchema,
  searchSortSchema,
} from '@repo/contracts';
import { z } from 'zod';
import { DEFAULT_LANGUAGE } from './language';

export type SearchParams = Omit<SearchNewsQuery, 'cursor'>;

export const DEFAULT_SORT = 'relevance';

// The form explains its limits. A link cannot, so its query is adapted to what the API accepts.
const toAcceptedQuery = (query: string): string =>
  query
    .replace(/\p{Cc}/gu, ' ')
    .slice(0, QUERY_MAX_LENGTH)
    .trim();

const urlSchema = z.object({
  q: z.string().transform(toAcceptedQuery).catch(''),
  sort: searchSortSchema.catch(DEFAULT_SORT),
  language: languageSchema.catch(DEFAULT_LANGUAGE),
  since: searchPeriodSchema.optional().catch(undefined),
  source: searchNewsQuerySchema.shape.source.catch(undefined),
});

export const hasFilters = ({ since, source }: SearchParams): boolean => Boolean(since || source);

export const withoutFilters = ({ q, sort, language }: SearchParams): SearchParams => ({
  q,
  sort,
  language,
});

/** The outlet is dropped: it may not publish in the other language. */
export const withLanguage = ({ params, language }: { params: SearchParams; language: Language }): SearchParams => ({
  ...params,
  language,
  source: undefined,
});

export const newSearch = (language: Language): SearchParams => ({ q: '', sort: DEFAULT_SORT, language });

export const parseSearchParams = (params: URLSearchParams): SearchParams => urlSchema.parse(Object.fromEntries(params));

export const toQueryString = ({ q, sort, language, since, source }: SearchParams): string => {
  const params = new URLSearchParams({ q });
  if (sort !== DEFAULT_SORT) params.set('sort', sort);
  if (language !== DEFAULT_LANGUAGE) params.set('language', language);
  if (since) params.set('since', since);
  if (source) params.set('source', source);
  return params.toString();
};

export const toHomePath = (language: Language): string =>
  language === DEFAULT_LANGUAGE ? '/' : `/?language=${language}`;

export const toSearchPath = (params: SearchParams): string => `/search?${toQueryString(params)}`;
