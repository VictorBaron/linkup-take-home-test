const CARDS = ['most-relevant', 'latest'];

export function SearchSkeleton() {
  return (
    <div role="status">
      <p className="mb-4 font-mono text-muted text-xs">Searching…</p>
      <div aria-hidden="true" className="flex flex-col gap-4 motion-safe:animate-pulse md:flex-row">
        {CARDS.map((card) => (
          <div key={card} className="grid-pattern h-96 flex-1 border border-line" />
        ))}
      </div>
    </div>
  );
}
