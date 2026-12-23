import { IndexStatusWidget } from '@/modules/news/widgets/IndexStatusWidget';
import { SearchBarWidget } from '@/modules/news/widgets/SearchBarWidget';
import { PageLayout } from '@/shared/ui/PageLayout';

export function HomePage() {
  return (
    <PageLayout title="News search engine" footer={<IndexStatusWidget />}>
      <div className="mx-auto max-w-3xl px-4 py-20 sm:py-32">
        <h1 className="mb-10 text-balance text-center font-serif text-5xl leading-none tracking-tight sm:text-7xl">
          Follow any topic in the news
        </h1>
        <SearchBarWidget />
      </div>
    </PageLayout>
  );
}
