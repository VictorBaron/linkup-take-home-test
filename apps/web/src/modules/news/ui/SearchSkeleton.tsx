const CARDS = ['most-relevant', 'latest'];

export function SearchSkeleton() {
  return (
    <div aria-hidden="true" className="flex flex-col gap-4 motion-safe:animate-pulse md:flex-row">
      {CARDS.map((card) => (
        <div key={card} className="grid-pattern h-96 flex-1 border border-line" />
      ))}
    </div>
  );
}
