import { useNavigate } from 'react-router';
import { type SearchParams, toSearchPath } from '../model/search-params';
import { SearchBar } from '../ui/SearchBar';

/** A new query keeps the current language, sort and filters. */
export function SearchBarWidget({ params }: { params: SearchParams }) {
  const navigate = useNavigate();
  return <SearchBar query={params.q} onSearch={(q) => navigate(toSearchPath({ ...params, q }))} />;
}
