import { useNavigate } from 'react-router';
import { type SearchParams, toSearchPath } from '../model/search-params';

/** Refining replaces the URL, so that Back returns to the previous search instead of undoing each filter. */
export const useRefineSearch = () => {
  const navigate = useNavigate();
  return (params: SearchParams) => navigate(toSearchPath(params), { replace: true, preventScrollReset: true });
};
