interface ConcurrentMap<Item, Result> {
  items: Item[];
  limit: number;
  run: (item: Item) => Promise<Result>;
}

/** Runs at most `limit` promises at a time and returns the results in the order of the items. */
export const mapWithConcurrency = async <Item, Result>({
  items,
  limit,
  run,
}: ConcurrentMap<Item, Result>): Promise<Result[]> => {
  const results: Result[] = [];
  const queue = items.entries();
  const work = async (): Promise<void> => {
    for (const [index, item] of queue) results[index] = await run(item);
  };
  await Promise.all(Array.from({ length: limit }, work));
  return results;
};
