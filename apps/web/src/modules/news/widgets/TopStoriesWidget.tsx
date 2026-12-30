import type { Language } from '@repo/contracts';
import { useId } from 'react';
import { ErrorNotice } from '@/shared/ui/ErrorNotice';
import { useIndexStatus, useTopStories } from '../api/news.queries';
import { TopStoriesSkeleton } from '../ui/TopStoriesSkeleton';
import { TopStoryCard } from '../ui/TopStoryCard';

export function TopStoriesWidget({ language }: { language: Language }) {
  const titleId = useId();
  return (
    <section>
      <h2 id={titleId} className="mb-6 font-serif text-3xl">
        Top stories
      </h2>
      <TopStories titleId={titleId} language={language} />
    </section>
  );
}

function TopStories({ titleId, language }: { titleId: string; language: Language }) {
  const indexStatus = useIndexStatus();
  const stories = useTopStories({
    language,
    isReady: !indexStatus.isPending,
    lastCollectedAt: indexStatus.data?.lastCollectedAt ?? null,
  });

  if (stories.isPending) return <TopStoriesSkeleton message="Loading the top stories…" />;
  if (stories.isError) {
    return (
      <ErrorNotice
        message="The top stories could not be loaded."
        isRetrying={stories.isFetching}
        onRetry={() => stories.refetch()}
      />
    );
  }
  if (stories.data.length > 0) {
    return (
      <ul aria-labelledby={titleId} className="grid border-line border-t border-l sm:grid-cols-2 lg:grid-cols-3">
        {stories.data.map((story) => (
          <TopStoryCard key={story.article.id} story={story} />
        ))}
      </ul>
    );
  }
  if (indexStatus.data?.isCollecting) return <TopStoriesSkeleton message="The first stories are on their way…" />;
  return <p className="text-muted">No stories yet. They appear after the next collection, within 15 minutes.</p>;
}
