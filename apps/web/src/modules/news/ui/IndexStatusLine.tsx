import type { IndexStatusDto } from '@repo/contracts';
import { useNow } from '@/shared/time/use-now';
import { formatAge } from '../model/relative-time';

const describe = ({ status, now }: { status: IndexStatusDto; now: Date }): string => {
  const { isCollecting, articleCount, sourceCount, lastCollectedAt } = status;
  if (articleCount === 0) return isCollecting ? 'Collecting the first articles…' : 'No articles collected yet';
  const size = `${articleCount.toLocaleString('en')} articles · ${sourceCount} outlets`;
  return lastCollectedAt ? `${size} · updated ${formatAge({ date: lastCollectedAt, now })}` : size;
};

export function IndexStatusLine({ status }: { status: IndexStatusDto }) {
  const now = useNow();
  return <p>{describe({ status, now })}</p>;
}
