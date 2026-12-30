import type { Language } from '@repo/contracts';
import { Navigate, useSearchParams } from 'react-router';
import { parseSearchParams, toHomePath, toSearchPath, withLanguage } from '@/modules/news/model/search-params';
import { IndexStatusWidget } from '@/modules/news/widgets/IndexStatusWidget';
import { LanguageWidget } from '@/modules/news/widgets/LanguageWidget';
import { SearchBarWidget } from '@/modules/news/widgets/SearchBarWidget';
import { SearchResultsWidget } from '@/modules/news/widgets/SearchResultsWidget';
import { SearchToolbarWidget } from '@/modules/news/widgets/SearchToolbarWidget';
import { PageLayout } from '@/shared/ui/PageLayout';

export function SearchPage() {
  const [urlParams] = useSearchParams();
  const params = parseSearchParams(urlParams);

  const toPath = (language: Language): string => toSearchPath(withLanguage({ params, language }));

  if (!params.q) return <Navigate to={toHomePath(params.language)} replace />;
  return (
    <PageLayout
      title={`${params.q} · News search engine`}
      homePath={toHomePath(params.language)}
      headerAction={<LanguageWidget language={params.language} toPath={toPath} />}
      footer={<IndexStatusWidget />}
    >
      <h1 className="sr-only">Results for “{params.q}”</h1>
      <div className="flex flex-col gap-5 border-line border-b px-4 py-6 sm:px-8">
        <SearchBarWidget params={params} />
        <SearchToolbarWidget params={params} />
      </div>
      <div className="px-4 py-8 sm:px-8">
        <SearchResultsWidget params={params} />
      </div>
    </PageLayout>
  );
}
