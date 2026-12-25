import type { FoundArticleDto } from '@repo/contracts';
import { ArticleImage } from './ArticleImage';
import { ArticleLink } from './ArticleLink';
import { ArticleMeta } from './ArticleMeta';
import { HighlightedText } from './HighlightedText';

export function ArticleRow({ article }: { article: FoundArticleDto }) {
  return (
    <li className="group relative flex gap-4 border-line border-b py-5 sm:gap-6">
      <div lang={article.language} className="flex min-w-0 flex-1 flex-col gap-2">
        <h3 className="wrap-anywhere font-serif text-xl leading-snug">
          <ArticleLink url={article.url}>
            <HighlightedText segments={article.titleSegments} />
          </ArticleLink>
        </h3>
        <p className="wrap-anywhere line-clamp-2 text-muted text-sm">
          <HighlightedText segments={article.excerptSegments} />
        </p>
        <div lang="en">
          <ArticleMeta article={article} />
        </div>
      </div>
      <div className="h-20 w-24 shrink-0 border border-line sm:h-24 sm:w-36">
        <ArticleImage url={article.imageUrl} />
      </div>
    </li>
  );
}
