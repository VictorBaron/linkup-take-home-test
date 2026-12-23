import { type IndexStatusDto, indexStatusSchema } from '@repo/contracts';
import { request } from '@/shared/api/http-client';

export const fetchIndexStatus = (): Promise<IndexStatusDto> =>
  request({ path: '/index-status', schema: indexStatusSchema });
