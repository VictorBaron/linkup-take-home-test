import {
  type IndexStatusDto,
  indexStatusSchema,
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

export const fetchSources = (): Promise<SourceDto[]> => request({ path: '/sources', schema: sourceListSchema });

export const fetchTopStories = (): Promise<TopStoryDto[]> =>
  request({ path: '/top-stories', schema: topStoryListSchema });

export const searchNews = ({ params, cursor }: { params: SearchParams; cursor: string }): Promise<SearchNewsResponse> =>
  request({
    path: `/search?${toQueryString(params)}${cursor && `&cursor=${encodeURIComponent(cursor)}`}`,
    schema: searchNewsResponseSchema,
  });
