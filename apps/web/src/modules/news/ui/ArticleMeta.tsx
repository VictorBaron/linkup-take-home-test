import type { ArticleDto } from '@repo/contracts';
import { formatAge } from '../model/relative-time';

export function ArticleMeta({ article: { source, publishedAt } }: { article: ArticleDto }) {
  return (
    <p className="font-mono text-muted text-xs">
      {source.name} · <time dateTime={publishedAt}>{formatAge({ date: publishedAt, now: new Date() })}</time>
    </p>
  );
}
