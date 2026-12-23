import type { FoundArticleDto } from '@repo/contracts';
import { useId } from 'react';
import { ArticleImage } from './ArticleImage';
import { ArticleLink } from './ArticleLink';
import { ArticleMeta } from './ArticleMeta';
import { HighlightedText } from './HighlightedText';

interface HighlightCardProps {
  label: string;
  article: FoundArticleDto;
}

export function HighlightCard({ label, article }: HighlightCardProps) {
  const labelId = useId();
  return (
    <article
      aria-labelledby={labelId}
      className="group relative flex min-w-0 flex-1 flex-col border border-line bg-surface transition-colors hover:border-ink"
    >
      <h2 id={labelId} className="flex items-center gap-2.5 border-line border-b px-5 py-3 font-mono text-xs uppercase">
        <span aria-hidden="true" className="size-2 bg-sage" />
        {label}
      </h2>
      <div className="h-44 border-line border-b sm:h-52">
        <ArticleImage url={article.imageUrl} />
      </div>
      <div lang={article.language} className="flex flex-1 flex-col gap-3 p-5">
        <h3 className="wrap-anywhere font-serif text-2xl leading-tight sm:text-3xl">
          <ArticleLink article={article} />
        </h3>
        <p className="wrap-anywhere mb-2 line-clamp-3 text-muted">
          <HighlightedText segments={article.excerptSegments} />
        </p>
        <div lang="en" className="mt-auto">
          <ArticleMeta article={article} />
        </div>
      </div>
    </article>
  );
}
