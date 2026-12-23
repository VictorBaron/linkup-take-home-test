import {
  languageSchema,
  type SearchNewsQuery,
  searchNewsQuerySchema,
  searchPeriodSchema,
  searchSortSchema,
} from '@repo/contracts';
import { z } from 'zod';

export type SearchParams = Omit<SearchNewsQuery, 'cursor'>;

export const DEFAULT_SORT = 'relevance';

const urlSchema = z.object({
  q: z.string().trim().catch(''),
  sort: searchSortSchema.catch(DEFAULT_SORT),
  language: languageSchema.optional().catch(undefined),
  since: searchPeriodSchema.optional().catch(undefined),
  source: searchNewsQuerySchema.shape.source.catch(undefined),
});

export const hasFilters = ({ language, since, source }: SearchParams): boolean => Boolean(language || since || source);

export const withoutFilters = ({ q, sort }: SearchParams): SearchParams => ({ q, sort });

export const parseSearchParams = (params: URLSearchParams): SearchParams => urlSchema.parse(Object.fromEntries(params));

export const toQueryString = ({ q, sort, language, since, source }: SearchParams): string => {
  const params = new URLSearchParams({ q });
  if (sort !== DEFAULT_SORT) params.set('sort', sort);
  if (language) params.set('language', language);
  if (since) params.set('since', since);
  if (source) params.set('source', source);
  return params.toString();
};

export const toSearchPath = (params: SearchParams): string => `/search?${toQueryString(params)}`;
