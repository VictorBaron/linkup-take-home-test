import { useSources } from '../api/news.queries';
import type { SearchParams } from '../model/search-params';
import { SearchToolbar } from '../ui/SearchToolbar';
import { useRefineSearch } from './use-refine-search';

export function SearchToolbarWidget({ params }: { params: SearchParams }) {
  const sources = useSources(params.language);
  const refineSearch = useRefineSearch();
  return <SearchToolbar params={params} sources={sources.data ?? []} onChange={refineSearch} />;
}
