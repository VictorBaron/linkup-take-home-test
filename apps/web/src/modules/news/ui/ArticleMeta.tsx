import type { ArticleDto } from '@repo/contracts';
import { useNow } from '@/shared/time/use-now';
import { formatAge } from '../model/relative-time';

export function ArticleMeta({ article: { source, publishedAt } }: { article: ArticleDto }) {
  const now = useNow();
  return (
    <p className="font-mono text-muted text-xs">
      {source.name} · <time dateTime={publishedAt}>{formatAge({ date: publishedAt, now })}</time>
    </p>
  );
}
