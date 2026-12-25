const CARDS = ['first', 'second', 'third'];

export function TopStoriesSkeleton({ message }: { message: string }) {
  return (
    <div role="status">
      <p className="mb-4 text-muted">{message}</p>
      <div aria-hidden="true" className="grid gap-4 motion-safe:animate-pulse sm:grid-cols-2 lg:grid-cols-3">
        {CARDS.map((card) => (
          <div key={card} className="grid-pattern h-72 border border-line" />
        ))}
      </div>
    </div>
  );
}
