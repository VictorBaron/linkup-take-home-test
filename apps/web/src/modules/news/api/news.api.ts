import {
  type IndexStatusDto,
  indexStatusSchema,
  type Language,
  type SearchNewsResponse,
  type SourceDto,
  searchNewsResponseSchema,
  sourceListSchema,
  type TopStoryDto,
  topStoryListSchema,
} from '@repo/contracts';
import { request } from '@/shared/api/http-client';
import { type SearchParams, toQueryString } from '../model/search-params';

export const fetchIndexStatus = (): Promise<IndexStatusDto> =>
  request({ path: '/index-status', schema: indexStatusSchema });

export const fetchSources = (language: Language): Promise<SourceDto[]> =>
  request({ path: `/sources?language=${language}`, schema: sourceListSchema });

export const fetchTopStories = (language: Language): Promise<TopStoryDto[]> =>
  request({ path: `/top-stories?language=${language}`, schema: topStoryListSchema });

export const searchNews = ({ params, cursor }: { params: SearchParams; cursor: string }): Promise<SearchNewsResponse> =>
  request({
    path: `/search?${toQueryString(params)}${cursor && `&cursor=${encodeURIComponent(cursor)}`}`,
    schema: searchNewsResponseSchema,
  });
