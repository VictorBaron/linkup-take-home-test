import { IndexStatusWidget } from '@/modules/news/widgets/IndexStatusWidget';
import { SearchBarWidget } from '@/modules/news/widgets/SearchBarWidget';
import { TopStoriesWidget } from '@/modules/news/widgets/TopStoriesWidget';
import { PageLayout } from '@/shared/ui/PageLayout';

export function HomePage() {
  return (
    <PageLayout title="News search engine">
      <div className="hero-grid border-line border-b px-4 py-16 sm:px-8 sm:py-28">
        <div className="mx-auto max-w-3xl">
          <h1 className="mb-10 text-balance text-center font-serif text-5xl leading-none tracking-tight sm:text-7xl">
            News, as it happens
          </h1>
          <SearchBarWidget />
          <div className="mx-auto mt-5 w-fit bg-paper px-2 text-center font-mono text-muted text-xs">
            <IndexStatusWidget />
          </div>
        </div>
      </div>
      <div className="px-4 py-10 sm:px-8 sm:py-14">
        <TopStoriesWidget />
      </div>
    </PageLayout>
  );
}
