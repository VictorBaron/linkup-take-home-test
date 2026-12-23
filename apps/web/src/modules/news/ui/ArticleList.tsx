import type { FoundArticleDto } from '@repo/contracts';
import { useId } from 'react';
import { ArticleRow } from './ArticleRow';

interface ArticleListProps {
  title: string;
  articles: FoundArticleDto[];
}

export function ArticleList({ title, articles }: ArticleListProps) {
  const titleId = useId();
  if (articles.length === 0) return null;
  return (
    <section>
      <h2 id={titleId} className="border-line border-b pb-3 font-serif text-2xl">
        {title}
      </h2>
      <ul aria-labelledby={titleId}>
        {articles.map((article) => (
          <ArticleRow key={article.id} article={article} />
        ))}
      </ul>
    </section>
  );
}
