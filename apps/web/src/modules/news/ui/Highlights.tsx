import type { SearchNewsResponse } from '@repo/contracts';
import { HighlightCard } from './HighlightCard';

type HighlightsProps = NonNullable<SearchNewsResponse['highlights']>;

export function Highlights({ mostRelevant, latest }: HighlightsProps) {
  if (mostRelevant.id === latest.id) return <HighlightCard label="Most relevant and latest" article={latest} />;
  return (
    <div className="flex flex-col gap-4 md:flex-row">
      <HighlightCard label="Most relevant" article={mostRelevant} />
      <HighlightCard label="Latest" article={latest} />
    </div>
  );
}
