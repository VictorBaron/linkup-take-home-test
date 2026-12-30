import type { FeedItem } from './feed-reader';

// Older dates are mistakes: news websites did not exist yet.
const EARLIEST_DATE = new Date('1990-01-01T00:00:00.000Z');

const dateOf = ({ publishedAt }: FeedItem): Date | null =>
  publishedAt && publishedAt >= EARLIEST_DATE ? publishedAt : null;

/**
 * Feeds mostly list the newest items first, so an item without a usable date takes the date of the one after it.
 * The collection date would make old articles look new.
 */
export const estimateMissingDates = (items: FeedItem[]): FeedItem[] => {
  let nearestDate = items.map(dateOf).findLast((date) => date !== null) ?? null;
  return items
    .toReversed()
    .map((item) => {
      nearestDate = dateOf(item) ?? nearestDate;
      return { ...item, publishedAt: nearestDate };
    })
    .toReversed();
};
