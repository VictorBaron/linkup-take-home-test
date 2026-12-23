import { IndexStatusWidget } from '@/modules/news/widgets/IndexStatusWidget';

export function HomePage() {
  return (
    <main className="mx-auto max-w-2xl px-4 py-12">
      <h1 className="mb-8 text-2xl font-semibold">News search engine</h1>
      <IndexStatusWidget />
    </main>
  );
}
