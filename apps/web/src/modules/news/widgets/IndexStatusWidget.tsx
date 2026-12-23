import { useIndexStatus } from '../api/news.queries';
import { IndexStatusLine } from '../ui/IndexStatusLine';

export function IndexStatusWidget() {
  const status = useIndexStatus();

  if (status.isPending) return <p role="status">Loading the index status…</p>;
  if (status.isError) return <p>Index status unavailable</p>;
  return <IndexStatusLine status={status.data} />;
}
