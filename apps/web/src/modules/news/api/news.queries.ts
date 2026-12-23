import type { IndexStatusDto } from '@repo/contracts';
import { useQuery } from '@tanstack/react-query';
import { fetchIndexStatus } from './news.api';

const FILLING_POLL_MS = 2_000;
const IDLE_POLL_MS = 60_000;

const pollInterval = (status: IndexStatusDto | undefined): number =>
  status && (status.isCollecting || status.articleCount === 0) ? FILLING_POLL_MS : IDLE_POLL_MS;

export const useIndexStatus = () =>
  useQuery({
    queryKey: ['index-status'],
    queryFn: fetchIndexStatus,
    refetchInterval: ({ state }) => pollInterval(state.data),
  });
