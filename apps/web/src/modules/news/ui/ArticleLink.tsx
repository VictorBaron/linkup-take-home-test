import type { FoundArticleDto } from '@repo/contracts';
import { HighlightedText } from './HighlightedText';

/** Its click area covers the closest positioned parent, so that a whole card opens the article. */
export function ArticleLink({ article: { url, titleSegments } }: { article: FoundArticleDto }) {
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className="decoration-1 decoration-sage underline-offset-4 after:absolute after:inset-0 group-hover:underline"
    >
      <HighlightedText segments={titleSegments} />
    </a>
  );
}
