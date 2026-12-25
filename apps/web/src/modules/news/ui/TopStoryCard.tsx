import type { TopStoryDto } from '@repo/contracts';
import { ArticleImage } from './ArticleImage';
import { ArticleLink } from './ArticleLink';
import { ArticleMeta } from './ArticleMeta';

export function TopStoryCard({ story: { article, sourceCount } }: { story: TopStoryDto }) {
  return (
    <li className="group relative flex flex-col border-line border-r border-b bg-surface">
      <div className="h-44 border-line border-b">
        <ArticleImage url={article.imageUrl} />
      </div>
      <div className="flex flex-1 flex-col gap-4 p-5">
        <h3 lang={article.language} className="wrap-anywhere font-serif text-2xl leading-tight">
          <ArticleLink url={article.url}>{article.title}</ArticleLink>
        </h3>
        <div className="mt-auto flex flex-col gap-2">
          <ArticleMeta article={article} />
          {sourceCount > 1 && (
            <p className="flex items-center gap-2 font-mono text-xs">
              <span aria-hidden="true" className="size-2 bg-sage" />
              Covered by {sourceCount} outlets
            </p>
          )}
        </div>
      </div>
    </li>
  );
}
