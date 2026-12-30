import { useSearchParams } from 'react-router';
import { newSearch, parseSearchParams, toHomePath } from '@/modules/news/model/search-params';
import { IndexStatusWidget } from '@/modules/news/widgets/IndexStatusWidget';
import { LanguageWidget } from '@/modules/news/widgets/LanguageWidget';
import { SearchBarWidget } from '@/modules/news/widgets/SearchBarWidget';
import { TopStoriesWidget } from '@/modules/news/widgets/TopStoriesWidget';
import { PageLayout } from '@/shared/ui/PageLayout';

export function HomePage() {
  const [urlParams] = useSearchParams();
  const { language } = parseSearchParams(urlParams);

  return (
    <PageLayout
      title="News search engine"
      homePath={toHomePath(language)}
      headerAction={<LanguageWidget language={language} toPath={toHomePath} />}
    >
      <div className="hero-grid border-line border-b px-4 py-16 sm:px-8 sm:py-28">
        <div className="mx-auto max-w-3xl">
          <h1 className="mb-10 text-balance text-center font-serif text-5xl leading-none tracking-tight sm:text-7xl">
            News, as it happens
          </h1>
          <SearchBarWidget params={newSearch(language)} />
          <div className="mx-auto mt-5 w-fit text-balance bg-paper px-2 text-center font-mono text-muted text-xs">
            <IndexStatusWidget />
          </div>
        </div>
      </div>
      <div className="px-4 py-10 sm:px-8 sm:py-14">
        <TopStoriesWidget language={language} />
      </div>
    </PageLayout>
  );
}
