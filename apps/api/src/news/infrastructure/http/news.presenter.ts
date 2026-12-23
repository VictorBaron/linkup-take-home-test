import type { IndexStatusDto } from '@repo/contracts';
import type { IndexStatus } from '../../application/get-index-status.use-case';

export const toIndexStatusDto = ({ lastCollectedAt, ...status }: IndexStatus): IndexStatusDto => ({
  ...status,
  lastCollectedAt: lastCollectedAt?.toISOString() ?? null,
});
