import type { IndexStatusDto } from '@repo/contracts';
import { formatAge } from '../model/relative-time';

const describe = ({ isCollecting, articleCount, sourceCount, lastCollectedAt }: IndexStatusDto): string => {
  if (articleCount === 0) return isCollecting ? 'Collecting the first articles…' : 'No articles collected yet';
  const size = `${articleCount.toLocaleString('en')} articles · ${sourceCount} outlets`;
  return lastCollectedAt ? `${size} · updated ${formatAge({ date: lastCollectedAt, now: new Date() })}` : size;
};

export function IndexStatusLine({ status }: { status: IndexStatusDto }) {
  return <p>{describe(status)}</p>;
}
