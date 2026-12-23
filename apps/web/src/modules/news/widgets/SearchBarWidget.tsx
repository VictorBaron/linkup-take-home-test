import { useNavigate } from 'react-router';
import { DEFAULT_SORT, type SearchParams, toSearchPath } from '../model/search-params';
import { SearchBar } from '../ui/SearchBar';

const NO_SEARCH: SearchParams = { q: '', sort: DEFAULT_SORT };

/** A new query keeps the current sort and filters. */
export function SearchBarWidget({ params = NO_SEARCH }: { params?: SearchParams }) {
  const navigate = useNavigate();
  return <SearchBar query={params.q} onSearch={(q) => navigate(toSearchPath({ ...params, q }))} />;
}
